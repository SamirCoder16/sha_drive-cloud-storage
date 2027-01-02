import { useSelector, useDispatch } from "react-redux";
import { getCurrentUser } from "../store/slices/user_session.js";
import {
  fetchDriveContent,
  setIsUploading,
  setUploadState,
} from "../store/slices/drive_slice.js";
import toast from "react-hot-toast";
import api from "../config/api";

const isFolderItem = (item) =>
  (item && item.type === "folder") ||
  (!item?.mime_type && item?.path !== undefined);

export function useDrive() {
  const dispatch = useDispatch();

  const { isUploading, uploadState, currentFolderId } = useSelector(
    (state) => state.driveSlice,
  );

  // Reusable API action runner with standard toast & callback
  const runAction = async (apiCall, successMsg, errorMsg, afterSuccess) => {
    try {
      const res = await apiCall();
      if (successMsg) {
        toast.success(successMsg);
      }
      if (afterSuccess) {
        await afterSuccess(res);
      }
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || errorMsg);
      return false;
    }
  };

  // File upload with simulated progress
  const uploadfiles = async (fileList, folder_id = currentFolderId) => {
    if (!fileList?.length) return;

    dispatch(setIsUploading(true));
    dispatch(setUploadState(0));

    const totalSize = Array.from(fileList).reduce(
      (acc, f) => acc + (f.size || 0),
      0,
    ); // This will calculate the total size of all files in bytes
    const step = 92 / Math.max(12, totalSize / 409715.2);
    let progress = 0;
    const interval = setInterval(() => {
      progress = Math.min(92, progress + step);
      dispatch(setUploadState(progress));
    }, 100);

    const formData = new FormData();
    Array.from(fileList).forEach((file) => {
      formData.append("files", file);
    });

    if (folder_id) formData.append("folder_id", folder_id);

    try {
      const { data } = await api.post("/api/files/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      clearInterval(interval);
      dispatch(setUploadState(100));
      await new Promise((r) => setTimeout(r, 300)); // Wait for 300ms to show the progress bar at 100%
      toast.success(
        `${data?.data?.files?.length || 0} file(s) uploaded successfully!`,
      );
      dispatch(fetchDriveContent(folder_id));
      dispatch(getCurrentUser()); // Update user storage usage after upload
    } catch (error) {
      clearInterval(interval);
      toast.error(error?.response?.data?.message || "File upload failed");
    } finally {
      clearInterval(interval);
      dispatch(setIsUploading(false));
      dispatch(setUploadState(0));
    }
  };

  // Create folder
  const createFolder = async (name, parent_id = currentFolderId) => {
    return await runAction(
      () =>
        api.post("/api/folders", {
          name,
          parent_id,
        }),
      "Your workspace is ready!",
      "error creating folder",
      async () => {
        await dispatch(fetchDriveContent(parent_id)).unwrap();
      },
    );
  };

  // Polymorphic operations (after file or folder item / id)
  const renameItem = async (item, newName) => {
    const isFolder = isFolderItem(item);
    const endPoint = isFolder ? "folders" : "files";
    const id = item.id || item;

    await runAction(
      () =>
        api.patch(`/api/${endPoint}/${id}/rename`, {
          name: newName,
        }),
      `${isFolder ? "Folder" : "File"} renamed!`,
      `Error renaming ${isFolder ? "folder" : "file"}`,
      () => dispatch(fetchDriveContent(currentFolderId)),
    );
  };

  // move file
  const moveItem = async (items, targetFolderId) => {
    const isFolder = isFolderItem(items);
    const endpoints = isFolder ? "folders" : "files";
    const payload = isFolder
      ? { parent_id: targetFolderId }
      : { target_folder: targetFolderId };

    const id = items.id || items;
    return runAction(
      () => api.patch(`/api/${endpoints}/${id}/move`, payload),
      `${isFolder ? "Folder" : "File"} moved!`,
      `Error moving ${isFolder ? "folder" : "file"}`,
      () => dispatch(fetchDriveContent(currentFolderId)),
    );
  };

  // delete file or folder
  const deleteItem = async (item) => {
    const isFolder = isFolderItem(item);
    const endpoints = isFolder ? "folders" : "files";
    const id = item.id || item;

    return runAction(
      () => api.delete(`/api/${endpoints}/${id}`),
      `${isFolder ? "Folder" : "File"} move to trash!`,
      `Error deleting ${isFolder ? "folder" : "file"}`,
      () => dispatch(fetchDriveContent(currentFolderId)),
    );
  };

  // restoreItem from trash
  const restoreItem = async (item) => {
    const endpoints = isFolderItem(item) ? "folders" : "files";
    const id = item?.id || item;

    return runAction(
      () => api.post(`/api/${endpoints}/${id}/restore`),
      `${isFolderItem(item) ? "Folder" : "File"} restored!`,
      `Error restoring ${isFolderItem(item) ? "folder" : "file"}`,
      () => dispatch(fetchDriveContent(currentFolderId)),
    );
  };

  // permanently delete item from trash
  const permanentlyDeleteItem = async (item) => {
    const endpoints = isFolderItem(item) ? "folders" : "files";
    const id = item?.id || item;

    return runAction(
      () => api.delete(`/api/${endpoints}/${id}/permanent`),
      `${isFolderItem(item) ? "Folder" : "File"} permanently deleted!`,
      `Error permanently deleting ${isFolderItem(item) ? "folder" : "file"}`,
      () => dispatch(fetchDriveContent(currentFolderId)),
    );
  };

  return {
    uploadfiles,
    createFolder,
    renameItem,
    moveItem,
    deleteItem,
    restoreItem,
    permanentlyDeleteItem,
    isUploading,
    uploadState,
  };
}

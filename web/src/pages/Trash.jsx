import React, { useEffect, useState } from "react";
import {
  LucideFolder,
  RotateCcwIcon,
  Trash2Icon,
  TrashIcon,
} from "lucide-react";
import { useDrive } from "../hooks/useDrive";
import { useDispatch } from "react-redux";
import { getCurrentUser } from "../store/slices/user_session.js";
import api from "../config/api";
import toast from "react-hot-toast";
import { Button } from "../components/ui/Button.jsx";
import { EmptyState } from "../components/ui/EmptyState.jsx";
import { Spinner } from "../components/ui/Spinner.jsx";
import { formatBytes, getFileIcon } from "../assets/assets.jsx";
import { ConfirmDialog } from "../components/ui/ConfirmDialog.jsx";

const TrashItemCard = ({ item, isFolder, onRestore, onDelete }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
      <div className="flex items-center gap-3 min-w-0 pr-2">
        {isFolder ? (
          <LucideFolder className="size-6 text-orange-600 shrink-0" />
        ) : (
          getFileIcon(item.mime_type)
        )}

        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900 truncate">
            {item.name}
          </p>
          {!isFolder && (
            <p className="text-[11px] text-slate-500">
              {formatBytes(item.size)}
            </p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition"
          title="Restore"
          onClick={() => onRestore(item)}
        >
          <RotateCcwIcon className="size-4" />
        </button>
        <button
          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition"
          title="Delete Permanently"
          onClick={() => onDelete(item)}
        >
          <TrashIcon className="size-4" />
        </button>
      </div>
    </div>
  );
};

const Trash = () => {
  const dispatch = useDispatch();

  const [{ files, folders }, setTrash] = useState({ files: [], folders: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [isEmptying, setIsEmptying] = useState(false);
  const [showEmptyConfirm, setShowEmptyConfirm] = useState(false);

  const { restoreItem, permanentlyDeleteItem } = useDrive();

  const handleFetchTrashItems = async () => {
    setIsLoading(true);

    try {
      const { data } = await api.get("/api/trash");
      setTrash({
        files: data?.data?.files || [],
        folders: data?.data?.folders || [],
      });
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to fetch trash items",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    handleFetchTrashItems();
  }, []);

  const hasItem = files.length > 0 || folders.length > 0;

  const handleEmptyTrash = async () => {
    setIsEmptying(true);

    try {
      const response = await api.delete("/api/trash/empty");
      toast.success(response.data?.message || "Trash emptied successfully");
      setTrash({ files: [], folders: [] });

      // refresh the user session to update the storage usage
      dispatch(getCurrentUser());
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to empty trash");
    } finally {
      setIsEmptying(false);
      setShowEmptyConfirm(false);
    }
  };

  const handleAction = async (actionFn, item, isFolder) => {
    const res = await actionFn(item);
    if (res) {
      setTrash((prev) => ({
        files: isFolder
          ? prev.files
          : prev.files.filter((f) => f.id !== item.id),
        folders: isFolder
          ? prev.folders.filter((f) => f.id !== item.id)
          : prev.folders,
      }));
    }
  };

  return (
    <div className="space-y-6 ">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-red-50 text-red-600 border border-red-200">
            <Trash2Icon className="size-5" />
          </div>
          <div>
            <h2 className="text-xl font-medium text-slate-900">Trash</h2>
            <p className="text-xs text-slate-500">
              Items in trash are soft deleted
            </p>
          </div>
        </div>
        {hasItem && (
          <Button
            variant="danger"
            size="sm"
            icon={TrashIcon}
            onClick={() => setShowEmptyConfirm(true)}
          >
            Empty Trash
          </Button>
        )}
      </div>
      {isLoading ? (
        <div className="py-20 flex justify-center">
          <Spinner size="lg" className="text-orange-600" />
        </div>
      ) : !hasItem ? (
        <EmptyState
          title="Trash is empty"
          description="Items you delete will show up here before being permanently removed"
          icon={Trash2Icon}
        />
      ) : (
        <div className="space-y-6">
          {[
            { title: "Folders", items: folders, isFolder: true },
            { title: "Files", items: files, isFolder: false },
          ]
            .filter(({ items }) => items.length > 0)
            .map(({ title, items, isFolder }) => (
              <div key={title} className="">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                  {title}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  {items.map((item) => (
                    <TrashItemCard
                      item={item}
                      isFolder={isFolder}
                      key={item.id}
                      onRestore={(it) => handleAction(restoreItem, it, isFolder)}
                      onDelete={(it) => handleAction(permanentlyDeleteItem, it, isFolder)}
                    />
                  ))}
                </div>
              </div>
            ))}

          <ConfirmDialog
            isOpen={showEmptyConfirm}
            onClose={() => setShowEmptyConfirm(false)}
            onConfirm={handleEmptyTrash}
            title="Empty Trash?"
            message="All items in trash will be permanently deleted. This action cannot be undone."
            confirmText="Empty trash"
            isLoading={isEmptying}
          />
        </div>
      )}
    </div>
  );
};

export default Trash;

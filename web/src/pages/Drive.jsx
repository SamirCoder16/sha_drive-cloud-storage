import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-hot-toast";
import Breadcrumbs from "../components/layout/Breadcrumbs";
import Filegrid from "../components/files/Filegrid";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  fetchDriveContent,
  setCurrentFolderId,
} from "../store/slices/drive_slice";
import { useDrive } from "../hooks/useDrive";
import Filepreview from "../components/files/Filepreview";
import Sharemodal from "../components/files/Sharemodal";
import RenameModal from "../components/files/RenameModal";
import Movemodal from "../components/files/Movemodal";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";

const Drive = () => {
  const navigate = useNavigate();
  const { deleteItem: removeDriveItem } = useDrive();

  const { folderId } = useParams();
  const dispatch = useDispatch();
  const { searchQuery, sortBy } = useSelector((state) => state.driveSlice);

  const [previewFile, setpreviewFile] = useState(null);
  const [shareItem, setshareItem] = useState(null);
  const [renameItem, setrenameItem] = useState(null);
  const [moveItem, setmoveItem] = useState(null);
  const [deleteItem, setdeleteItem] = useState(null);

  useEffect(() => {
    // this useEffect run when component mounts or when dependencies change
    const id = folderId || null;
    dispatch(setCurrentFolderId(id));
    dispatch(
      fetchDriveContent({ folderId: id, search: searchQuery, sort: sortBy }),
    )
      .unwrap()
      .catch((error) => toast.error(error));
  }, [folderId, searchQuery, sortBy, dispatch]);

  const handleDeleteItem = async () => {
    if (!deleteItem) return;

    await removeDriveItem(deleteItem);
    setdeleteItem(null);
    // toast.success(`"${deleteItem.name}" deleted successfully`);
  };

  return (
    <div className="space-y-4">
      {/* breadcrumbs */}
      <Breadcrumbs />
      {/* folders & files */}
      <Filegrid
        onFolderClick={(folder) => navigate(`/drive/${folder?.id}`)}
        onPreviewFile={setpreviewFile}
        onShareItem={setshareItem}
        onRenameItem={setrenameItem}
        onMoveItem={setmoveItem}
        onDeleteItem={setdeleteItem}
      />

      {/* Modals */}
      {/* preview file & folders */}
      {previewFile && (
        <Filepreview file={previewFile} onClose={() => setpreviewFile(null)} />
      )}
      {/* share item */}
      {shareItem && (
        <Sharemodal
          item={shareItem}
          isOpen={!!shareItem}
          onClose={() => setshareItem(null)}
        />
      )}
      {/* rename item TODO: have to fixed the error which I get coz of redux immutability */}
      {renameItem && (
        <RenameModal
          item={renameItem}
          isOpen={!!renameItem}
          onClose={() => setrenameItem(null)}
        />
      )}
      {/* move item TODO: have to fixed the error which I get coz of redux immutability */}
      {moveItem && (
        <Movemodal
          items={moveItem}
          isOpen={!!moveItem}
          onClose={() => setmoveItem(null)}
        />
      )}
      {/* delete item TODO: have to fixed the error which I get coz of redux immutability */}
      {deleteItem && (
        <ConfirmDialog
          isOpen={!!deleteItem}
          onClose={() => setdeleteItem(null)}
          onConfirm={handleDeleteItem}
          title={`Move "${deleteItem.name}" to Trash`}
          message="You can restore this item from Trash at any time"
          confirmText="Move to Trash"
        />
      )}
    </div>
  );
};

export default Drive;

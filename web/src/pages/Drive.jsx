import React, { useEffect, useState } from "react";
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
import { IdCard } from "lucide-react";

const Drive = () => {
  const navigate = useNavigate();
  const { deleteItem: removeDriveItem } = useDrive();

  const { folderId } = useParams();
  const dispatch = useDispatch();

  const [previewFile, setpreviewFile] = useState(null);
  const [shareItem, setshareItem] = useState(null);
  const [renameItem, setrenameItem] = useState(null);
  const [moveItem, setmoveItem] = useState(null);
  const [deleteItem, setdeleteItem] = useState(null);

  useEffect(() => {
    const id = folderId || null;
    dispatch(setCurrentFolderId(id));
    dispatch(fetchDriveContent(id));
  }, [folderId, fetchDriveContent, setCurrentFolderId]);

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
      />
    </div>
  );
};

export default Drive;

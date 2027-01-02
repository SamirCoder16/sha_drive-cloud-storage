import React, { useEffect, useState } from "react";
import { useDrive } from "../../hooks/useDrive";
import { Modal } from "../ui/Modal";
import { HardDriveIcon, LucideFolder } from "lucide-react";
import { Button } from "../ui/Button";
import api from "../../config/api";
import toast from "react-hot-toast";

const Movemodal = ({ items, onClose, isOpen }) => {
  const [availableFolders, setavailableFolders] = useState([]);
  const [selectedFolderId, setSelectedFolderId] = useState(null);
  const [isMoving, setIsMoving] = useState(false);

  const { moveItem } = useDrive();

  // fetch available folders when modal opens
  useEffect(() => {
    if (!isOpen) return;
    // Fetch all the top level foldrs which user owns
    api
      .get("/api/folders")
      .then((response) => {
        const folders = response?.data?.data?.folders || [];
        setavailableFolders(
          folders.filter(
            (folder) =>
              (items?.type !== "folder" &&
                items?.item_type !== "folder") ||
              folder.id !== items.id,
          ),
        );
      })
      .catch((error) => {
        toast.error(
          error.response?.data?.message || "Failed to load destination folders",
        );
      });

    // cleanup function to reset state when modal closes
    return () => {
      setavailableFolders([]);
      setSelectedFolderId(null);
    };
  }, [items, isOpen]);

  const handleMove = async () => {
    if (!items) return;

    setIsMoving(true);
    await moveItem(items, selectedFolderId);
    setIsMoving(false);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Move "${items.name}" `}>
      <div className="space-y-4">
        <p className="text-xs font-medium text-slate-500 ">
          Select destination folder :{" "}
        </p>
        <div className="bg-slate-50 border border-slate-200 rounded-xl max-h-60 overflow-y-auto divide-y divide-slate-200 p-1">
          <button
            onClick={() => setSelectedFolderId(null)}
            type="button"
            disabled={isMoving}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition
              ${selectedFolderId === null ? "bg-orange-50 text-orange-700 border border-orange-200 font-semibold" : "text-slate-700 hover:bg-slate-100"}`}
          >
            <HardDriveIcon className="size-4 text-orange-600" />
            <span>my drive (Root) </span>
          </button>

          {/* subfolders list */}
          {availableFolders.map((folder) => (
            <button
              key={folder.id}
              onClick={() => setSelectedFolderId(folder.id)}
              type="button"
              disabled={isMoving}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition
              ${selectedFolderId === folder.id ? "bg-orange-50 text-orange-700 border border-orange-200 font-semibold" : "text-slate-700 hover:bg-slate-100"}`}
            >
              <LucideFolder className="size-4 text-orange-600 fill-orange-500/20" />
              <span className="truncate">{folder.name}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" isLoading={isMoving} onClick={handleMove}>
            {isMoving ? "Moving..." : "Move here"}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default Movemodal;

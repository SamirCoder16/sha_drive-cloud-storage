import React from "react";
import { useSelector } from "react-redux";
import { Spinner } from "../ui/Spinner";
import { EmptyState } from "../ui/EmptyState";
import FolderCard from "../folders/FolderCard";
import FileCard from "./FileCard";

const Filegrid = ({
  onFolderClick,
  onPreviewFile,
  onShareItem,
  onRenameItem,
  onMoveItem,
  onDeleteItem,
}) => {
  // Accessing folders, files, and loading state from Redux store
  const { folders, files, isDriveLoading } = useSelector(
    (state) => state.driveSlice,
  );

  if (isDriveLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Spinner size="lg" className="text-orange-600" />
        <p className="text-sm font-semibold">Loading items...</p>
      </div>
    );
  }

  const hasFolders = folders && folders.length > 0;
  const hasFiles = files && files.length > 0;

  if (!hasFolders && !hasFiles) {
    return (
      <div>
        <EmptyState />
      </div>
    );
  }

  return (
    <div>
      {/* Folders section */}
      {hasFolders && (
        <div>
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Folders
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {folders.map((folder) => (
              <FolderCard
                key={folder?.id}
                folder={folder}
                onClick={onFolderClick}
                onShare={(item) => onShareItem({ ...item, type: "folder" })}
                onRename={(item) => onRenameItem({ ...item, type: "folder" })}
                onMove={(item) => onMoveItem({ ...item, type: "folder" })}
                onDelete={(item) => onDeleteItem({ ...item, type: "folder" })}
              />
            ))}
          </div>
        </div>
      )}
      {/* Files section */}
      {hasFiles && (
        <div className="mt-4">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Files
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {files.map((file) => {
              return (
                <FileCard
                  key={file?.id}
                  file={file}
                  onPreview={onPreviewFile}
                  onShare={(item) => onShareItem({ ...item, type: "file" })}
                  onRename={(item) => onRenameItem({ ...item, type: "file" })}
                  onMove={(item) => onMoveItem({ ...item, type: "file" })}
                  onDelete={(item) => onDeleteItem({ ...item, type: "file" })}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default Filegrid;

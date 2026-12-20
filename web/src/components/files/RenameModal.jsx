import React, { useEffect, useState } from "react";
import { Modal } from "../ui/Modal";
import { useDrive } from "../../hooks/useDrive";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";

const RenameModal = ({ item, isOpen, onClose }) => {
  const [name, setname] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const { renameItem } = useDrive();

  useEffect(() => {
    // fetch current name of the item when modal is opened
    if (item) setname(item.name);
    return () => {
      setname("");
    };
  }, [item]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim() || !item) return;
    setIsLoading(true);
    renameItem(item, name);

    setIsLoading(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Rename ${item?.item_type == "folder" ? "folder" : "file"}`}
      className=""
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="New Name"
          value={name}
          onChange={(e) => setname(e.target.value)}
          autoFocus
          required
        />

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={onClose} type="button">
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!name.trim()}
            type="submit"
            isLoading={isLoading}
          >
            Rename
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default RenameModal;

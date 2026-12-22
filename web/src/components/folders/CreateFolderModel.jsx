import React, { useState } from "react";
import { useDrive } from "../../hooks/useDrive";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";

const CreateFolderModel = ({ isOpen, onClose }) => {
  const [name, setName] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const { createFolder } = useDrive();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim()) return;
    setIsLoading(true);

    try {
      await createFolder(name.trim());
      setName("");
      onClose();
    } catch (error) {
      console.error("Failed to create folder:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal Modal isOpen={isOpen} onClose={onClose} title="Create Folder">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={"Folder Name"}
          placeholder={"untitled folder"}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          required
        />

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button varient={"ghost"} type="button" onClick={onClose}>
            Cancel
          </Button>

          <Button
            varient={"primary"}
            type="submit"
            disabled={!name.trim()}
            isLoading={isLoading}
          >
            Create
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateFolderModel;

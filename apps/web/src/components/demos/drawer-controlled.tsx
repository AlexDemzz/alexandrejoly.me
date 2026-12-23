import { Button } from "@portfolio/ui/components/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerStage,
  DrawerTitle,
} from "@registry/drawer/drawer";
import { DrawerAudio } from "@registry/drawer/drawer-sound";
import { useState } from "react";

export const DrawerControlled = () => {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex w-full flex-col gap-6">
      <Drawer onOpenChange={setOpen} open={open}>
        <DrawerStage>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Paid</DrawerTitle>
              <DrawerDescription>18.50 by card</DrawerDescription>
            </DrawerHeader>
          </DrawerContent>
        </DrawerStage>
        <DrawerAudio />
      </Drawer>
      <Button className="self-start" onClick={() => setOpen(!open)}>
        {open ? "Start a new order" : "Pay 18.50"}
      </Button>
    </div>
  );
};

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerStage,
  DrawerTitle,
  DrawerTrigger,
} from "@registry/drawer/drawer";
import { DrawerAudio } from "@registry/drawer/drawer-sound";

export const DrawerOneKey = () => (
  <Drawer>
    <DrawerStage className="w-full">
      <DrawerTrigger>Receipt</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Order 1042</DrawerTitle>
          <DrawerDescription>Paid by card, 18.50</DrawerDescription>
        </DrawerHeader>
      </DrawerContent>
    </DrawerStage>
    <DrawerAudio />
  </Drawer>
);

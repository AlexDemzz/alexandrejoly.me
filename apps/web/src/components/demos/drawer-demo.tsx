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

interface Slip {
  key: string;
  lines?: [item: string, price: string][];
  note: string;
  title: string;
}

const tables: Slip[] = [
  {
    key: "1",
    lines: [
      ["Espresso", "2.50"],
      ["Croissant", "3.00"],
      ["Total", "5.50"],
    ],
    note: "Seated at 10:05",
    title: "Table 1",
  },
  {
    key: "2",
    lines: [
      ["Two flat whites", "8.00"],
      ["Banana bread", "4.50"],
      ["Total", "12.50"],
    ],
    note: "Seated at 10:20",
    title: "Table 2",
  },
  {
    key: "3",
    lines: [
      ["Omelette", "11.00"],
      ["Orange juice", "5.00"],
      ["Total", "16.00"],
    ],
    note: "Seated at 10:25",
    title: "Table 3",
  },
  {
    key: "4",
    lines: [
      ["Filter coffee", "3.50"],
      ["Total", "3.50"],
    ],
    note: "Seated at 10:40",
    title: "Table 4",
  },
  {
    key: "5",
    lines: [
      ["Granola", "8.00"],
      ["Eggs Benedict", "13.00"],
      ["Pancakes", "11.00"],
      ["Cappuccino", "4.00"],
      ["Matcha latte", "5.00"],
      ["Still water", "3.00"],
      ["Total", "44.00"],
    ],
    note: "Seated at 10:45",
    title: "Table 5",
  },
];

const day: Slip[] = [
  { key: "Tips", note: "Shared at closing", title: "Tips, 23.40" },
  {
    key: "Refunds",
    note: "One order, back to the card",
    title: "Refunds, 9.00",
  },
  { key: "Total", note: "31 orders since 8:00", title: "Today, 412.50" },
];

export const DrawerDemo = () => (
  <Drawer>
    <DrawerStage className="w-full max-w-xl">
      {tables.map((slip) => (
        <DrawerTrigger
          aria-label={slip.title}
          key={slip.key}
          payload={slip}
          shape="round"
        >
          {slip.key}
        </DrawerTrigger>
      ))}
      {day.map((slip) => (
        <DrawerTrigger key={slip.key} payload={slip}>
          {slip.key}
        </DrawerTrigger>
      ))}
      <DrawerContent<Slip>>
        {(slip) => (
          <>
            <DrawerHeader>
              <DrawerTitle>{slip?.title}</DrawerTitle>
              <DrawerDescription>{slip?.note}</DrawerDescription>
            </DrawerHeader>
            {slip?.lines && (
              <dl className="mt-1 w-56 text-sm">
                {slip.lines.map(([item, price]) => (
                  <div
                    className="flex justify-between last:font-semibold"
                    key={item}
                  >
                    <dt>{item}</dt>
                    <dd className="tabular-nums">{price}</dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        )}
      </DrawerContent>
    </DrawerStage>
    <DrawerAudio />
  </Drawer>
);

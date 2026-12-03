import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type { ComponentProps } from "react";

// The home row, without the stock shadcn Item. Item prints about 2.5 KB of
// utility classes per row; across the home's rows that is most of the page and
// drops its text-to-HTML ratio under the 5% that agent-readiness audits ask
// for. These parts print only `data-slot` hooks and draw the row from
// `index.css`.

const ItemLight = ({ render, ...props }: useRender.ComponentProps<"div">) =>
  useRender({
    defaultTagName: "div",
    // `group/item` drives the logos' hover and focus animations.
    props: mergeProps<"div">({ className: "group/item" }, props),
    render,
    state: { slot: "item-light" },
  });

const ItemLightMedia = (props: ComponentProps<"div">) => (
  <div data-slot="item-light-media" {...props} />
);

const ItemLightContent = (props: ComponentProps<"div">) => (
  <div data-slot="item-light-content" {...props} />
);

const ItemLightTitle = (props: ComponentProps<"div">) => (
  <div data-slot="item-light-title" {...props} />
);

const ItemLightDescription = (props: ComponentProps<"p">) => (
  <p data-slot="item-light-description" {...props} />
);

export {
  ItemLight,
  ItemLightContent,
  ItemLightDescription,
  ItemLightMedia,
  ItemLightTitle,
};

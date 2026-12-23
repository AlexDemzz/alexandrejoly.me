import type { LabItemName, RegistryItemName } from "@/lib/registry";

export interface Usage {
  imports: string;
  markup: string;
}

/**
 * The usage snippet of each docs page, imports apart from markup as in the
 * shadcn docs. Plain strings, apart from the JSX in `registry-docs.tsx`, so
 * the build can highlight them in Node.
 */
export const REGISTRY_USAGE: Record<RegistryItemName, Usage> = {
  hint: {
    imports: `import { Hint, HintContent, HintTrigger } from "@/components/ui/hint";`,
    markup: `<Hint>
  <HintTrigger>
    Label
    <CircleHelpIcon />
  </HintTrigger>
  <HintContent>A short explanation of the label.</HintContent>
</Hint>`,
  },
  "infinite-scroll": {
    imports: `import {
  InfiniteScroll,
  InfiniteScrollContent,
  InfiniteScrollSentinel,
  InfiniteScrollViewport,
} from "@/components/ui/infinite-scroll";`,
    markup: `<InfiniteScroll
  hasNextPage={hasNextPage}
  isFetchingNextPage={isFetchingNextPage}
  onFetchNextPage={() => fetchNextPage()}
>
  <InfiniteScrollViewport
    aria-label="Items"
    className="h-96"
    role="region"
    tabIndex={0}
  >
    <InfiniteScrollContent>
      {items.map((item) => (
        <div key={item.id}>{item.title}</div>
      ))}
      <InfiniteScrollSentinel />
    </InfiniteScrollContent>
  </InfiniteScrollViewport>
</InfiniteScroll>`,
  },
  "item-inset-separator": {
    imports: `import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { ItemInsetSeparator } from "@/components/ui/item-inset-separator";`,
    markup: `<div className="flex flex-col">
  {projects.map((project, index) => (
    <Item key={project.id}>
      <ItemMedia variant="icon">
        <FolderIcon />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{project.name}</ItemTitle>
        <ItemDescription>{project.description}</ItemDescription>
      </ItemContent>
      {index < projects.length - 1 && <ItemInsetSeparator />}
    </Item>
  ))}
</div>`,
  },
  lightbox: {
    imports: `import {
  Lightbox,
  LightboxActions,
  LightboxClose,
  LightboxContent,
  LightboxCounter,
  LightboxItem,
  LightboxNext,
  LightboxPrevious,
  LightboxZoom,
} from "@/components/ui/lightbox";`,
    markup: `<Lightbox>
  {photos.map((photo) => (
    <LightboxItem
      height={photo.height}
      href={photo.src}
      key={photo.src}
      width={photo.width}
    >
      <img alt={photo.alt} src={photo.thumbnail} />
    </LightboxItem>
  ))}
  <LightboxContent>
    <LightboxCounter />
    <LightboxActions>
      <LightboxZoom />
      <LightboxClose />
    </LightboxActions>
    <LightboxPrevious />
    <LightboxNext />
  </LightboxContent>
</Lightbox>`,
  },
  marquee: {
    imports: `import {
  Marquee,
  MarqueeContent,
  MarqueeItem,
  MarqueePause,
  MarqueeViewport,
} from "@/components/ui/marquee";`,
    markup: `<Marquee>
  <MarqueePause />
  <MarqueeViewport>
    <MarqueeContent>
      <MarqueeItem>Item 1</MarqueeItem>
      <MarqueeItem>Item 2</MarqueeItem>
    </MarqueeContent>
  </MarqueeViewport>
</Marquee>`,
  },
  "notification-badge": {
    imports: `import {
  NotificationBadge,
  NotificationBadgeContent,
  NotificationBadgeIndicator,
} from "@/components/ui/notification-badge";`,
    markup: `<NotificationBadge value={3}>
  <NotificationBadgeContent>
    <Button aria-label="Notifications, 3 unread" size="icon" variant="outline">
      <BellIcon />
    </Button>
  </NotificationBadgeContent>
  <NotificationBadgeIndicator />
</NotificationBadge>`,
  },
  onboarding: {
    imports: `import {
  Onboarding,
  OnboardingContent,
  OnboardingDescription,
  OnboardingFooter,
  OnboardingHeader,
  OnboardingIndicator,
  OnboardingNav,
  OnboardingNextButton,
  OnboardingPrevButton,
  OnboardingStep,
  OnboardingTitle,
} from "@/components/ui/onboarding";`,
    markup: `<Onboarding onComplete={() => setOpen(false)} totalSteps={2}>
  <OnboardingContent>
    <OnboardingStep value={1}>
      <OnboardingHeader>
        <OnboardingTitle>Step 1</OnboardingTitle>
        <OnboardingDescription>A short description of step 1.</OnboardingDescription>
      </OnboardingHeader>
    </OnboardingStep>
    <OnboardingStep value={2}>
      <OnboardingHeader>
        <OnboardingTitle>Step 2</OnboardingTitle>
        <OnboardingDescription>A short description of step 2.</OnboardingDescription>
      </OnboardingHeader>
    </OnboardingStep>
  </OnboardingContent>
  <OnboardingFooter>
    <OnboardingIndicator />
    <OnboardingNav>
      <OnboardingPrevButton />
      <OnboardingNextButton />
    </OnboardingNav>
  </OnboardingFooter>
</Onboarding>`,
  },
};

/** The usage snippet of each item documented on its lab page. */
export const LAB_ITEM_USAGE: Record<LabItemName, Usage> = {
  toast: {
    imports: `import { createToaster } from "@ui-sdk/react/toast";

import {
  Toast,
  ToastDial,
  ToastLever,
  ToastRegion,
  ToastStage,
  ToastStop,
} from "@/components/ui/literal-ui/toast/toast";
import { ToastAudio } from "@/components/ui/literal-ui/toast/toast-sound";

const toaster = createToaster();`,
    markup: `<Toast onToast={() => "Toast is ready"} toaster={toaster}>
  <ToastStage>
    <ToastRegion />
    <ToastDial />
    <ToastStop />
    <ToastLever />
  </ToastStage>
  <ToastAudio />
</Toast>`,
  },
  carousel: {
    imports: `import {
  Carousel,
  CarouselContent,
  CarouselFocus,
  CarouselItem,
  CarouselNext,
  CarouselPlayToggle,
  CarouselPrevious,
  CarouselStage,
} from "@/components/ui/literal-ui/carousel/carousel";
import { CarouselAudio } from "@/components/ui/literal-ui/carousel/carousel-sound";`,
    markup: `<Carousel>
  <CarouselStage>
    <CarouselContent aria-label="Slides">
      <CarouselItem>
        <img alt="Dunes at dusk" src="/dunes.jpg" />
      </CarouselItem>
      <CarouselItem>
        <img alt="A forest in fog" src="/forest.jpg" />
      </CarouselItem>
    </CarouselContent>
    <CarouselFocus />
    <CarouselPlayToggle />
    <CarouselPrevious />
    <CarouselNext />
  </CarouselStage>
  <CarouselAudio />
</Carousel>`,
  },
  radio: {
    imports: `import {
  Radio,
  RadioGroup,
  RadioGroupItem,
  RadioOff,
  RadioStage,
  RadioTuning,
  RadioVolume,
} from "@/components/ui/literal-ui/radio/radio";
import { RadioAudio } from "@/components/ui/literal-ui/radio/radio-sound";`,
    markup: `<Radio>
  <RadioStage>
    <RadioOff />
    <RadioGroup aria-label="Station">
      <RadioGroupItem src="/jazz.mp3" value="jazz">
        Jazz
      </RadioGroupItem>
      <RadioGroupItem src="/news.mp3" value="news">
        News
      </RadioGroupItem>
    </RadioGroup>
    <RadioVolume />
    <RadioTuning />
  </RadioStage>
  <RadioAudio />
</Radio>`,
  },
  typewriter: {
    imports: `import {
  Typewriter,
  TypewriterClear,
  TypewriterInput,
  TypewriterStage,
} from "@/components/ui/literal-ui/typewriter/typewriter";
import { TypewriterAudio } from "@/components/ui/literal-ui/typewriter/typewriter-sound";`,
    markup: `<Typewriter>
  <TypewriterStage>
    <TypewriterInput aria-label="Title" placeholder="Name your story" />
    <TypewriterClear />
  </TypewriterStage>
  <TypewriterAudio />
</Typewriter>`,
  },
  drawer: {
    imports: `import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerStage,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/literal-ui/drawer/drawer";
import { DrawerAudio } from "@/components/ui/literal-ui/drawer/drawer-sound";`,
    markup: `<Drawer>
  <DrawerStage>
    <DrawerTrigger>Open</DrawerTrigger>
    <DrawerContent>
      <DrawerHeader>
        <DrawerTitle>Order 1042</DrawerTitle>
        <DrawerDescription>Paid by card, 18.50</DrawerDescription>
      </DrawerHeader>
    </DrawerContent>
  </DrawerStage>
  <DrawerAudio />
</Drawer>`,
  },
};

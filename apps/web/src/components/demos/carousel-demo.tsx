import {
  Carousel,
  CarouselFocus,
  CarouselNext,
  CarouselPrevious,
  CarouselContent,
  CarouselItem,
  CarouselStage,
  CarouselPlayToggle,
} from "@registry/carousel/carousel";
import { CarouselImage } from "@registry/carousel/carousel-image";
import { CarouselAudio } from "@registry/carousel/carousel-sound";

const slides = [
  { alt: "Sand dunes at dusk", name: "dunes" },
  { alt: "A pine forest in fog", name: "forest" },
  { alt: "A glacier above a lake", name: "glacier" },
  { alt: "A red canyon at noon", name: "canyon" },
  { alt: "An alpine meadow", name: "meadow" },
  { alt: "A fishing harbour", name: "harbor" },
];

export const CarouselDemo = () => (
  <Carousel className="w-full max-w-xl">
    <CarouselStage>
      <CarouselContent aria-label="Holiday slides">
        {slides.map((slide) => (
          <CarouselItem key={slide.name}>
            <CarouselImage
              alt={slide.alt}
              className="size-full object-cover"
              height={848}
              src={`/lab/literal-ui/carousel/${slide.name}.webp`}
              srcDepth={`/lab/literal-ui/carousel/${slide.name}.depth.png`}
              width={1264}
            />
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselFocus />
      <CarouselPlayToggle />
      <CarouselPrevious />
      <CarouselNext />
    </CarouselStage>
    <CarouselAudio />
  </Carousel>
);

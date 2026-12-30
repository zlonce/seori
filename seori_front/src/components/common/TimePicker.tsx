import { useEffect, useLayoutEffect, useRef, useState } from "react";
import styles from "./TimePicker.module.css";

const ITEM_HEIGHT = 40;
const SETTLE_MS = 90;

interface Props {
  value: string;
  onChange: (value: string) => void;
}

interface WheelItem {
  label: string;
  value: number;
}

interface WheelProps {
  items: WheelItem[];
  selected: number;
  onSelect: (value: number) => void;
}

function Wheel({ items, selected, onSelect }: WheelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const selectedIndex = Math.max(
    0,
    items.findIndex((i) => i.value === selected),
  );
  const [liveIndex, setLiveIndex] = useState(selectedIndex);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && Math.round(el.scrollTop / ITEM_HEIGHT) !== selectedIndex) {
      el.scrollTop = selectedIndex * ITEM_HEIGHT;
    }
  }, [selectedIndex]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleScroll = () => {
    const el = ref.current;
    if (!el) return;
    const idx = Math.min(
      items.length - 1,
      Math.max(0, Math.round(el.scrollTop / ITEM_HEIGHT)),
    );
    setLiveIndex(idx);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (items[idx].value !== selected) onSelect(items[idx].value);
    }, SETTLE_MS);
  };

  const scrollToIndex = (idx: number) => {
    ref.current?.scrollTo({ top: idx * ITEM_HEIGHT, behavior: "smooth" });
  };

  return (
    <div ref={ref} className={styles.wheel} onScroll={handleScroll}>
      {items.map((item, idx) => (
        <div
          key={item.value}
          className={`${styles.item} ${idx === liveIndex ? styles.itemSelected : ""}`}
          onClick={() => scrollToIndex(idx)}
        >
          {item.label}
        </div>
      ))}
    </div>
  );
}

const HOURS: WheelItem[] = Array.from({ length: 24 }, (_, i) => ({
  label: String(i).padStart(2, "0"),
  value: i,
}));
const MINUTES: WheelItem[] = Array.from({ length: 60 }, (_, i) => ({
  label: String(i).padStart(2, "0"),
  value: i,
}));

export default function TimePicker({ value, onChange }: Props) {
  const [hour, minute] = value.split(":").map(Number);

  const emit = (h: number, m: number) => {
    onChange(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  };

  return (
    <div className={styles.picker}>
      <div className={styles.band} />
      <Wheel items={HOURS} selected={hour} onSelect={(h) => emit(h, minute)} />
      <Wheel
        items={MINUTES}
        selected={minute}
        onSelect={(m) => emit(hour, m)}
      />
    </div>
  );
}

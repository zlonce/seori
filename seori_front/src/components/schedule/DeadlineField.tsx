import { useState } from "react";
import TimePicker from "../common/TimePicker";
import styles from "./SchedulePage.module.css";

interface Props {
  value: string;
  onChange: (value: string) => void;
}

const DEFAULT_TIME = "21:00";

export default function DeadlineField({ value, onChange }: Props) {
  const [date = "", time] = value.split("T");
  const [pendingTime, setPendingTime] = useState(DEFAULT_TIME);
  const [timeOpen, setTimeOpen] = useState(false);
  const currentTime = time ? time.slice(0, 5) : pendingTime;

  const handleDateChange = (next: string) => {
    onChange(next ? `${next}T${currentTime}` : "");
  };

  const handleTimeChange = (next: string) => {
    setPendingTime(next);
    if (date) onChange(`${date}T${next}`);
  };

  return (
    <div>
      <div className={styles.deadlineRow}>
        <input
          type="date"
          className={`${styles.deadlineInput} ${styles.deadlineDate}`}
          value={date}
          onChange={(e) => handleDateChange(e.target.value)}
        />
        <button
          type="button"
          className={`${styles.deadlineInput} ${styles.deadlineTimeBtn} ${timeOpen ? styles.deadlineTimeBtnActive : ""}`}
          onClick={() => setTimeOpen((v) => !v)}
        >
          {currentTime}
        </button>
      </div>
      {timeOpen && (
        <div className={styles.timePickerWrap}>
          <TimePicker value={currentTime} onChange={handleTimeChange} />
        </div>
      )}
    </div>
  );
}

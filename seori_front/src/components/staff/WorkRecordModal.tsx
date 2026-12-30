import { useState } from "react";
import type { WorkShiftResponse } from "../../api/workShift";
import { updateWorkShiftAPI } from "../../api/workShift";
import TimePicker from "../common/TimePicker";
import styles from "./WorkRecordModal.module.css";

interface Props {
  date: string;
  record: WorkShiftResponse;
  onClose: () => void;
  onSaved: () => void;
}

const DEFAULT_START = "18:30";
const DEFAULT_END = "21:30";

export default function WorkRecordModal({
  date,
  record,
  onClose,
  onSaved,
}: Props) {
  const [startTime, setStartTime] = useState(
    record.startTime ?? DEFAULT_START,
  );
  const [endTime, setEndTime] = useState(record.endTime ?? DEFAULT_END);
  const [active, setActive] = useState<"start" | "end" | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    if (startTime >= endTime) {
      setError("퇴근 시간은 출근 시간보다 늦어야 합니다.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await updateWorkShiftAPI(record.id, { startTime, endTime });
      onSaved();
      onClose();
    } catch {
      setError("저장에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.titleRow}>
          <h3 className={styles.title}>
            {date} 근무 기록
            {record.startTime === null && (
              <span className={styles.scheduledBadge}> (예정)</span>
            )}
          </h3>
        </div>

        <div className={styles.timeRow}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="work-start-time">
              출근
            </label>
            <button
              id="work-start-time"
              type="button"
              className={`${styles.input} ${active === "start" ? styles.inputActive : ""}`}
              onClick={() => setActive(active === "start" ? null : "start")}
            >
              {startTime}
            </button>
          </div>
          <span className={styles.dash}>~</span>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="work-end-time">
              퇴근
            </label>
            <button
              id="work-end-time"
              type="button"
              className={`${styles.input} ${active === "end" ? styles.inputActive : ""}`}
              onClick={() => setActive(active === "end" ? null : "end")}
            >
              {endTime}
            </button>
          </div>
        </div>

        {active && (
          <TimePicker
            key={active}
            value={active === "start" ? startTime : endTime}
            onChange={active === "start" ? setStartTime : setEndTime}
          />
        )}

        {error && <p className={styles.error}>{error}</p>}

        <div className={styles.buttons}>
          <button
            className={styles.cancelBtn}
            onClick={onClose}
            disabled={loading}
          >
            취소
          </button>
          <button
            className={styles.saveBtn}
            onClick={handleSave}
            disabled={loading}
          >
            {loading ? "저장 중..." : "저장"}
          </button>
        </div>
      </div>
    </div>
  );
}

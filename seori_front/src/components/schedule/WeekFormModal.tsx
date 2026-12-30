import { DAY_KO, formatShort, getWeekDates } from "./scheduleUtils";
import DeadlineField from "./DeadlineField";
import modalStyles from "../common/ConfirmModal.module.css";
import styles from "./SchedulePage.module.css";

interface Props {
  title: string;
  /** 모달 제목 아래에 보여줄 보조 문구 (예: 주 범위) */
  subtitle?: string;
  /** 넘기면 시작일 입력을 보여줌 (주 생성 전용) */
  weekStart?: string;
  onWeekStartChange?: (value: string) => void;
  days: boolean[];
  onDaysChange: React.Dispatch<React.SetStateAction<boolean[]>>;
  /** 이미 확정된 요일: 토글 불가 */
  lockedDays?: Set<number>;
  deadline: string;
  onDeadlineChange: (value: string) => void;
  error?: string | null;
  submitLabel: string;
  onSubmit: () => void;
  onCancel: () => void;
}

/** 월요일 날짜 ~ 일요일 날짜 (예: 1/4(월) ~ 1/10(일)) */
function formatWeekLabel(weekStart: string): string {
  const dates = getWeekDates(weekStart);
  return `${formatShort(dates[0])}(${DAY_KO[0]}) ~ ${formatShort(dates[6])}(${DAY_KO[6]})`;
}

export default function WeekFormModal({
  title,
  subtitle,
  weekStart,
  onWeekStartChange,
  days,
  onDaysChange,
  lockedDays,
  deadline,
  onDeadlineChange,
  error,
  submitLabel,
  onSubmit,
  onCancel,
}: Props) {
  return (
    <div className={modalStyles.overlay} onClick={onCancel}>
      <div className={styles.formModal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.formModalHeader}>
          <h3 className={styles.formModalTitle}>{title}</h3>
          {subtitle && <span className={styles.formModalSubtitle}>{subtitle}</span>}
        </div>

        {weekStart !== undefined && onWeekStartChange && (
          <div className={styles.formModalField}>
            <p className={styles.createFormHint}>투표 주</p>
            <div className={styles.weekPicker}>
              <span className={styles.weekPickerLabel}>{formatWeekLabel(weekStart)}</span>
              <input
                type="date"
                className={styles.weekPickerInput}
                value={weekStart}
                onChange={(e) => onWeekStartChange(e.target.value)}
                onClick={(e) => {
                  try {
                    e.currentTarget.showPicker();
                  } catch {
                    /* showPicker 미지원 브라우저는 기본 동작 사용 */
                  }
                }}
              />
            </div>
          </div>
        )}

        <div className={styles.formModalField}>
          <p className={styles.createFormHint}>영업일 선택 (화요일 기본 휴무)</p>
          <div className={styles.dayToggleGrid}>
            {DAY_KO.map((day, i) => (
              <button
                key={i}
                type="button"
                className={`${styles.dayToggleBtn} ${days[i] ? styles.dayToggleBtnOn : styles.dayToggleBtnOff}`}
                onClick={() =>
                  onDaysChange((prev) => prev.map((v, j) => (j === i ? !v : v)))
                }
                disabled={lockedDays?.has(i)}
              >
                {day}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.formModalField}>
          <p className={styles.createFormHint}>투표 마감일</p>
          <DeadlineField value={deadline} onChange={onDeadlineChange} />
        </div>

        {error && <p className={styles.fieldError}>{error}</p>}

        <div className={styles.formActions}>
          <button type="button" className={styles.cancelBtn} onClick={onCancel}>
            취소
          </button>
          <button type="button" className={styles.submitBtn} onClick={onSubmit}>
            {submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

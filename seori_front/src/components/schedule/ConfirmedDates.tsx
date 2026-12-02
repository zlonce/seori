import type { ScheduleAssignment } from "../../api/schedule";
import { DAY_KO, formatShort } from "./scheduleUtils";
import styles from "./SchedulePage.module.css";

interface Props {
  dates: Array<{ date: string; dayIdx: number }>;
  assignments: ScheduleAssignment[];
}

export default function ConfirmedDates({ dates, assignments }: Props) {
  return (
    <div className={styles.section}>
      <h3 className={styles.sectionTitle}>확정 일정</h3>
      <div className={styles.dateRows}>
        {dates.map(({ date, dayIdx }) => (
          <div key={date} className={styles.dateRow}>
            <div className={styles.dateLabel}>
              <span className={styles.dayNameBold}>{DAY_KO[dayIdx]}</span>
              <span className={styles.daySmDate}>{formatShort(date)}</span>
            </div>
            <div className={styles.tagRow}>
              {assignments
                .filter((a) => a.workDate === date)
                .map((a) => (
                  <span key={a.userId} className={styles.confirmedName}>
                    {a.userName}
                  </span>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

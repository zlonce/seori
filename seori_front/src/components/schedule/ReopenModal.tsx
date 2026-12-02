import { useState } from "react";
import { isFutureDeadline, tomorrowDeadlineStr } from "./scheduleUtils";
import modalStyles from "../common/ConfirmModal.module.css";
import styles from "./SchedulePage.module.css";

interface Props {
  message: string;
  onConfirm: (votingDeadline: string) => void;
  onCancel: () => void;
}

export default function ReopenModal({ message, onConfirm, onCancel }: Props) {
  const [deadline, setDeadline] = useState(tomorrowDeadlineStr);
  const [invalid, setInvalid] = useState(false);

  const handleSubmit = () => {
    if (!isFutureDeadline(deadline)) {
      setInvalid(true);
      return;
    }
    onConfirm(deadline);
  };

  return (
    <div className={modalStyles.overlay} onClick={onCancel}>
      <div className={modalStyles.modal} onClick={(e) => e.stopPropagation()}>
        <p className={modalStyles.message} style={{ whiteSpace: "pre-line" }}>{message}</p>
        <label className={styles.modalField}>
          <span className={styles.createFormHint}>새 투표 마감일</span>
          <input
            type="datetime-local"
            className={styles.deadlineInput}
            value={deadline}
            onChange={(e) => { setDeadline(e.target.value); setInvalid(false); }}
          />
          {invalid && <span className={styles.fieldError}>현재 이후의 시간을 선택해주세요.</span>}
        </label>
        <div className={modalStyles.btns}>
          <button className={modalStyles.cancelBtn} onClick={onCancel}>취소</button>
          <button className={modalStyles.confirmBtn} onClick={handleSubmit}>다시 열기</button>
        </div>
      </div>
    </div>
  );
}

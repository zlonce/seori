import { useState, useMemo, type ReactNode } from "react";
import { closeVotingAPI, saveVotesAPI } from "../../api/schedule";
import type { ScheduleWeek, ScheduleWeekDetail } from "../../api/schedule";
import ConfirmModal from "../common/ConfirmModal";
import { DAY_KO } from "./scheduleUtils";
import VoteTable from "./VoteTable";
import styles from "./SchedulePage.module.css";

interface Props {
  currentDetail: ScheduleWeekDetail;
  businessDates: Array<{ date: string; dayIdx: number }>;
  confirmedSection: ReactNode;
  myId: string;
  isManagerOrAbove: boolean;
  isOwner: boolean;
  onRefreshDetail: () => Promise<void>;
  onUpdateWeekInfo: (updated: ScheduleWeek) => void;
  onError: (msg: string) => void;
}

export default function VotingView({
  currentDetail,
  businessDates,
  confirmedSection,
  myId,
  isManagerOrAbove,
  isOwner,
  onRefreshDetail,
  onUpdateWeekInfo,
  onError,
}: Props) {
  const serverVotes = useMemo(
    () =>
      new Set(
        currentDetail.votes
          .filter((v) => v.userId === myId)
          .map((v) => v.availableDate),
      ),
    [currentDetail, myId],
  );

  const [confirmingClose, setConfirmingClose] = useState(false);
  const [draft, setDraft] = useState<Set<string> | null>(null);
  const localVoteSet = draft ?? serverVotes;
  const voteDirty = draft !== null;

  const toggleMyVote = (date: string) => {
    setDraft((prev) => {
      const next = new Set(prev ?? serverVotes);
      if (next.has(date)) next.delete(date);
      else next.add(date);
      return next;
    });
  };

  const handleSaveVotes = async () => {
    const saved = draft;
    try {
      await saveVotesAPI(currentDetail.id, Array.from(localVoteSet));
      await onRefreshDetail();
      setDraft((cur) => (cur === saved ? null : cur));
    } catch {
      onError("투표 저장에 실패했습니다.");
    }
  };

  const handleCloseVoting = async () => {
    setConfirmingClose(false);
    try {
      const updated = await closeVotingAPI(currentDetail.id);
      onUpdateWeekInfo(updated);
    } catch {
      onError("투표 마감에 실패했습니다.");
    }
  };

  const votesFor = (date: string) =>
    currentDetail.votes.filter((v) => v.availableDate === date);

  return (
    <>
      {businessDates.length === 0 && (
        <p className={styles.waitMsg}>
          투표할 날짜가 없습니다.{isManagerOrAbove && " 영업일 수정에서 요일을 추가해주세요."}
        </p>
      )}

      {!isOwner && businessDates.length > 0 && (
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>내 투표</h3>
          <div className={styles.myVoteGrid}>
            {businessDates.map(({ date, dayIdx }) => (
              <button
                key={date}
                className={`${styles.dayBtn} ${localVoteSet.has(date) ? styles.dayBtnOn : ""}`}
                onClick={() => toggleMyVote(date)}
              >
                <span className={styles.dayBtnName}>{DAY_KO[dayIdx]}</span>
                <span className={styles.dayBtnDate}>
                  {new Date(date + "T00:00:00").getDate()}
                </span>
              </button>
            ))}
          </div>
          <button
            className={`${styles.saveVoteBtn} ${voteDirty ? styles.saveVoteBtnActive : ""}`}
            onClick={handleSaveVotes}
            disabled={!voteDirty}
          >
            저장하기
          </button>
        </div>
      )}

      {businessDates.length > 0 && (
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>투표 현황</h3>
          <VoteTable businessDates={businessDates} votesFor={votesFor} myId={myId} />
        </div>
      )}

      {confirmedSection}

      {isManagerOrAbove && (
        <button className={styles.closeBtn} onClick={() => setConfirmingClose(true)}>
          투표 마감
        </button>
      )}

      {confirmingClose && (
        <ConfirmModal
          message="투표를 마감하시겠어요?"
          confirmLabel="마감"
          onConfirm={handleCloseVoting}
          onCancel={() => setConfirmingClose(false)}
        />
      )}
    </>
  );
}

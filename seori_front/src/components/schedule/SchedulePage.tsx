import { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import {
  getWeeksAPI,
  getWeekDetailAPI,
  createWeekAPI,
  updateBusinessDaysAPI,
  type ScheduleWeek,
  type ScheduleWeekDetail,
} from "../../api/schedule";
import { getMyWorkShiftsAPI, type WorkShiftResponse } from "../../api/workShift";
import { getSpecialDaysAPI } from "../../api/specialDay";
import {
  DAY_KO,
  DEFAULT_BUSINESS_DAYS,
  PREFETCH_COUNT,
  BADGE_CLASS,
  STATUS_LABEL,
  toLocalStr,
  getBusinessDates,
  formatDeadline,
  formatWeekRange,
  defaultDeadlineStr,
  isFutureDeadline,
} from "./scheduleUtils";
import CreateWeekForm from "./CreateWeekForm";
import VotingView from "./VotingView";
import ClosedView from "./ClosedView";
import ConfirmedView from "./ConfirmedView";
import ConfirmedDates from "./ConfirmedDates";
import WorkCalendar from "../staff/WorkCalendar";
import WorkTimeList from "../staff/WorkTimeList";
import styles from "./SchedulePage.module.css";

type Tab = "weekly" | "calendar";

function findCurrentWeekIdx(weeks: ScheduleWeek[]) {
  const today = toLocalStr(new Date());
  return weeks.findIndex((w) => {
    const end = new Date(w.weekStartDate + "T00:00:00");
    end.setDate(end.getDate() + 6);
    return w.weekStartDate <= today && today <= toLocalStr(end);
  });
}

export default function SchedulePage() {
  const { user } = useAuth();
  const isManagerOrAbove = user?.role === "ROLE_OWNER" || user?.role === "ROLE_MANAGER";
  const isOwner = user?.role === "ROLE_OWNER";
  const showCalendarTab = user?.role === "ROLE_STAFF" || user?.role === "ROLE_MANAGER";
  const myId = user?.userId ?? "";

  const [tab, setTab] = useState<Tab>("weekly");

  const today = new Date();
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth() + 1);
  const [calRecords, setCalRecords] = useState<WorkShiftResponse[]>([]);
  const [calSpecialDates, setCalSpecialDates] = useState<Set<string>>(new Set());
  const [calLoading, setCalLoading] = useState(false);

  const fetchCalendarData = async () => {
    setCalLoading(true);
    try {
      const [recs, specials] = await Promise.all([
        getMyWorkShiftsAPI(calYear, calMonth),
        getSpecialDaysAPI(calYear, calMonth),
      ]);
      setCalRecords(recs);
      setCalSpecialDates(new Set(specials.map((s) => s.date)));
    } catch {
      setCalRecords([]);
      showError("근무 달력을 불러오지 못했습니다.");
    } finally {
      setCalLoading(false);
    }
  };

  useEffect(() => {
    if (tab === "calendar") fetchCalendarData();
  }, [tab, calYear, calMonth]);

  const prevCalMonth = () => {
    if (calMonth === 1) { setCalYear((y) => y - 1); setCalMonth(12); }
    else setCalMonth((m) => m - 1);
  };
  const nextCalMonth = () => {
    if (calMonth === 12) { setCalYear((y) => y + 1); setCalMonth(1); }
    else setCalMonth((m) => m + 1);
  };

  const cacheRef = useRef<Map<number, ScheduleWeekDetail>>(new Map());
  const activeWeekIdRef = useRef<number | null>(null);

  const [weeks, setWeeks] = useState<ScheduleWeek[]>([]);
  const [currentDetail, setCurrentDetail] = useState<ScheduleWeekDetail | null>(null);

  const [weekIdx, setWeekIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newWeekDays, setNewWeekDays] = useState<boolean[]>([...DEFAULT_BUSINESS_DAYS]);
  const [newWeekDeadline, setNewWeekDeadline] = useState("");
  const [customWeekStart, setCustomWeekStart] = useState("");
  const [editingDays, setEditingDays] = useState(false);
  const [draftDays, setDraftDays] = useState<boolean[]>([]);
  const [draftDeadline, setDraftDeadline] = useState("");

  const week = weeks[weekIdx];
  const businessDates = currentDetail ? getBusinessDates(currentDetail) : [];
  // 근무 배정이 있는 날짜는 확정일: 다시 연 투표에서는 보여주기만 함
  const assignedDates = new Set(currentDetail?.assignments.map((a) => a.workDate));
  const confirmedDates = businessDates.filter(({ date }) => assignedDates.has(date));
  const openDates = businessDates.filter(({ date }) => !assignedDates.has(date));
  const lockedDayIdxs = new Set(
    currentDetail?.status === "CONFIRMED" ? [] : confirmedDates.map((d) => d.dayIdx),
  );
  const confirmedSection = currentDetail && confirmedDates.length > 0 && (
    <ConfirmedDates dates={confirmedDates} assignments={currentDetail.assignments} />
  );

  const nextWeekStart = (() => {
    if (weeks.length === 0) {
      const today = new Date();
      const day = today.getDay();
      const daysToMonday = day === 0 ? 1 : day === 1 ? 0 : 8 - day;
      const monday = new Date(today);
      monday.setDate(today.getDate() + daysToMonday);
      return toLocalStr(monday);
    }
    const last = weeks[weeks.length - 1];
    const d = new Date(last.weekStartDate + "T00:00:00");
    d.setDate(d.getDate() + 7);
    return toLocalStr(d);
  })();

  const weekStart = customWeekStart || nextWeekStart;

  // 선택한 날짜가 속한 주의 월요일로 보정
  const handleWeekStartChange = (value: string) => {
    if (!value) { setCustomWeekStart(""); setNewWeekDeadline(defaultDeadlineStr(nextWeekStart)); return; }
    const d = new Date(value + "T00:00:00");
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const monday = toLocalStr(d);
    setCustomWeekStart(monday);
    setNewWeekDeadline(defaultDeadlineStr(monday));
  };

  const resetCreateForm = () => {
    setShowCreateForm(false);
    setNewWeekDays([...DEFAULT_BUSINESS_DAYS]);
    setNewWeekDeadline("");
    setCustomWeekStart("");
  };

  const showError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(null), 3000);
  };

  const loadWeekDetail = async (weekId: number) => {
    activeWeekIdRef.current = weekId;
    const cached = cacheRef.current.get(weekId);
    if (cached) { setCurrentDetail(cached); return; }
    setDetailLoading(true);
    try {
      const detail = await getWeekDetailAPI(weekId);
      cacheRef.current.set(weekId, detail);
      if (activeWeekIdRef.current === weekId) setCurrentDetail(detail);
    } catch {
      if (activeWeekIdRef.current === weekId) setCurrentDetail(null);
      showError("주차 정보를 불러오지 못했습니다.");
    } finally {
      setDetailLoading(false);
    }
  };

  const refreshDetail = async (weekId: number) => {
    const detail = await getWeekDetailAPI(weekId);
    cacheRef.current.set(weekId, detail);
    setCurrentDetail(detail);
    setWeeks((prev) =>
      prev.map((w) =>
        w.id === weekId ? { ...w, status: detail.status, businessDays: detail.businessDays } : w,
      ),
    );
  };

  const updateCachedWeekInfo = (updated: ScheduleWeek) => {
    setWeeks((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
    const existing = cacheRef.current.get(updated.id);
    if (existing) {
      const merged: ScheduleWeekDetail = { ...existing, ...updated };
      cacheRef.current.set(updated.id, merged);
      if (activeWeekIdRef.current === updated.id) setCurrentDetail(merged);
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const fetchedWeeks = await getWeeksAPI();
        setWeeks(fetchedWeeks);
        if (fetchedWeeks.length === 0) return;

        const recentWeeks = fetchedWeeks.slice(-PREFETCH_COUNT);
        const latestVoting = [...fetchedWeeks].reverse().find((w) => w.status === "VOTING");
        if (latestVoting && !recentWeeks.some((w) => w.id === latestVoting.id)) recentWeeks.push(latestVoting);
        const details = await Promise.all(recentWeeks.map((w) => getWeekDetailAPI(w.id)));
        details.forEach((d) => cacheRef.current.set(d.id, d));

        const currentWeekIdx = findCurrentWeekIdx(fetchedWeeks);
        setWeekIdx(currentWeekIdx !== -1 ? currentWeekIdx : fetchedWeeks.length - 1);
      } catch {
        showError("데이터를 불러오지 못했습니다.");
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (!week) return;
    setEditingDays(false);
    resetCreateForm();
    loadWeekDetail(week.id);
  }, [week?.id]);

  const handleSubmitCreate = async () => {
    if (weeks.some((w) => w.weekStartDate === weekStart)) {
      showError("이미 생성된 주차입니다.");
      return;
    }
    try {
      const created = await createWeekAPI(weekStart, newWeekDays, newWeekDeadline);
      cacheRef.current.set(created.id, { ...created, votes: [], assignments: [] });
      const sorted = [...weeks, created].sort((a, b) => a.weekStartDate.localeCompare(b.weekStartDate));
      setWeeks(sorted);
      setWeekIdx(sorted.findIndex((w) => w.id === created.id));
      resetCreateForm();
    } catch {
      showError("주차 생성에 실패했습니다.");
    }
  };

  const openSettingsEditor = (target: ScheduleWeek) => {
    setDraftDays([...target.businessDays]);
    setDraftDeadline(target.votingDeadline.slice(0, 16));
    setEditingDays(true);
  };

  // 다시 연 직후에는 요일을 추가할 수 있도록 설정 패널을 열어줌
  const handleReopened = (updated: ScheduleWeek) => {
    updateCachedWeekInfo(updated);
    if (activeWeekIdRef.current === updated.id) openSettingsEditor(updated);
  };

  const handleSaveDays = async () => {
    if (!currentDetail) return;
    const deadlineChanged = draftDeadline !== currentDetail.votingDeadline.slice(0, 16);
    if (!draftDeadline || (deadlineChanged && !isFutureDeadline(draftDeadline))) {
      showError("투표 마감일은 현재 이후의 시간을 선택해주세요.");
      return;
    }
    try {
      const updated = await updateBusinessDaysAPI(currentDetail.id, draftDays, draftDeadline);
      updateCachedWeekInfo(updated);
      setEditingDays(false);
    } catch {
      showError("투표 설정 수정에 실패했습니다.");
    }
  };

  const votingWeekIdx = weeks.map((w) => w.status).lastIndexOf("VOTING");
  const votingDetail =
    votingWeekIdx !== -1 ? cacheRef.current.get(weeks[votingWeekIdx].id) : undefined;
  // 확정일에 남아있는 이전 투표는 제외하고 판단
  const hasVoted =
    !isOwner &&
    (votingDetail?.votes.some(
      (v) => v.userId === myId && !votingDetail.assignments.some((a) => a.workDate === v.availableDate),
    ) ?? false);

  const goToVoting = () => {
    setTab("weekly");
    setWeekIdx(votingWeekIdx);
  };

  const goToThisWeek = () => {
    const idx = findCurrentWeekIdx(weeks);
    setTab("weekly");
    setWeekIdx(idx !== -1 ? idx : weeks.length - 1);
  };

  const titleBtn = (
    <h2 className={styles.title}>
      <button className={styles.titleBtn} onClick={goToThisWeek}>일정</button>
    </h2>
  );

  const voteBtn = votingWeekIdx !== -1 && (
    <button
      className={`${styles.voteNavBtn} ${hasVoted ? styles.voteNavBtnDone : ""}`}
      onClick={goToVoting}
    >
      {isOwner ? "투표 확인" : hasVoted ? "투표 확인" : "투표하기"}
    </button>
  );

  const tabBar = showCalendarTab && (
    <div className={styles.tabs}>
      <button
        className={`${styles.tab} ${tab === "weekly" ? styles.activeTab : ""}`}
        onClick={() => setTab("weekly")}
      >
        주간
      </button>
      <button
        className={`${styles.tab} ${tab === "calendar" ? styles.activeTab : ""}`}
        onClick={() => setTab("calendar")}
      >
        달력
      </button>
    </div>
  );

  if (tab === "calendar" && showCalendarTab) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          {titleBtn}
          {voteBtn}
        </div>
        {tabBar}
        {errorMsg && <p className={styles.waitMsg}>{errorMsg}</p>}
        <div className={styles.monthNav}>
          <button className={styles.navBtn} onClick={prevCalMonth}>
            <ChevronLeft size={20} />
          </button>
          <span className={styles.weekRange}>{calYear}년 {calMonth}월</span>
          <button className={styles.navBtn} onClick={nextCalMonth}>
            <ChevronRight size={20} />
          </button>
        </div>
        {calLoading ? (
          <p className={styles.waitMsg}>불러오는 중...</p>
        ) : (
          <>
            <WorkCalendar
              year={calYear}
              month={calMonth}
              records={calRecords}
              specialDates={calSpecialDates}
              onRefresh={fetchCalendarData}
            />
            <WorkTimeList records={calRecords} onRefresh={fetchCalendarData} />
          </>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className={styles.container}>
        <h2 className={styles.title}>일정</h2>
        {tabBar}
        <p className={styles.waitMsg}>불러오는 중...</p>
      </div>
    );
  }

  if (weeks.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <h2 className={styles.title}>일정</h2>
          {isManagerOrAbove && (
            <button
              className={styles.createBtn}
              onClick={() => { setShowCreateForm(true); setNewWeekDeadline(defaultDeadlineStr(nextWeekStart)); }}
            >
              + 주 생성
            </button>
          )}
        </div>
        {tabBar}
        {showCreateForm && (
          <CreateWeekForm
            weekStart={weekStart}
            onWeekStartChange={handleWeekStartChange}
            newWeekDays={newWeekDays}
            setNewWeekDays={setNewWeekDays}
            votingDeadline={newWeekDeadline}
            setVotingDeadline={setNewWeekDeadline}
            onSubmit={handleSubmitCreate}
            onCancel={resetCreateForm}
          />
        )}
        {errorMsg && <p className={styles.waitMsg}>{errorMsg}</p>}
        <p className={styles.waitMsg}>등록된 주차가 없습니다.</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        {titleBtn}
        <div className={styles.headerActions}>
          {voteBtn}
          {isManagerOrAbove && !showCreateForm && (
            <button
              className={styles.createBtn}
              onClick={() => { setShowCreateForm(true); setNewWeekDeadline(defaultDeadlineStr(nextWeekStart)); }}
            >
              + 주 생성
            </button>
          )}
        </div>
      </div>

      {tabBar}

      {errorMsg && <p className={styles.waitMsg}>{errorMsg}</p>}

      {showCreateForm && (
        <CreateWeekForm
          weekStart={weekStart}
          onWeekStartChange={handleWeekStartChange}
          newWeekDays={newWeekDays}
          setNewWeekDays={setNewWeekDays}
          votingDeadline={newWeekDeadline}
          setVotingDeadline={setNewWeekDeadline}
          onSubmit={handleSubmitCreate}
          onCancel={resetCreateForm}
        />
      )}

      <div className={styles.weekNav}>
        <button className={styles.navBtn} onClick={() => setWeekIdx((i) => i - 1)} disabled={weekIdx === 0}>
          <ChevronLeft size={20} />
        </button>
        <div className={styles.weekCenter}>
          <span className={styles.weekRange}>{week ? formatWeekRange(week.weekStartDate) : ""}</span>
          <div className={styles.weekMeta}>
            {week && (
              <>
                <span className={styles.deadline}>마감 {formatDeadline(week.votingDeadline)}</span>
                <span className={`${styles.badge} ${BADGE_CLASS[currentDetail?.status ?? week.status]}`}>
                  {STATUS_LABEL[currentDetail?.status ?? week.status]}
                </span>
                {isManagerOrAbove && (currentDetail?.status ?? week.status) !== "CONFIRMED" && (
                  <button
                    className={styles.editDaysBtn}
                    onClick={editingDays
                      ? () => setEditingDays(false)
                      : () => { if (currentDetail) openSettingsEditor(currentDetail); }
                    }
                  >
                    {editingDays ? "닫기" : "투표 설정 수정"}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        <button className={styles.navBtn} onClick={() => setWeekIdx((i) => i + 1)} disabled={weekIdx === weeks.length - 1}>
          <ChevronRight size={20} />
        </button>
      </div>

      {editingDays && currentDetail?.status !== "CONFIRMED" && (
        <div className={styles.editDaysPanel}>
          <p className={styles.editDaysPanelTitle}>투표 설정 수정</p>
          <p className={styles.createFormHint}>영업일</p>
          <div className={styles.dayToggleGrid}>
            {DAY_KO.map((day, i) => (
              <button
                key={i}
                className={`${styles.dayToggleBtn} ${draftDays[i] ? styles.dayToggleBtnOn : styles.dayToggleBtnOff}`}
                onClick={() => setDraftDays((prev) => prev.map((v, j) => (j === i ? !v : v)))}
                disabled={lockedDayIdxs.has(i)}
              >
                {day}
              </button>
            ))}
          </div>
          <p className={styles.createFormHint} style={{ marginTop: 14 }}>투표 마감일</p>
          <input
            type="datetime-local"
            className={styles.deadlineInput}
            value={draftDeadline}
            onChange={(e) => setDraftDeadline(e.target.value)}
          />
          <div className={styles.formActions}>
            <button className={styles.cancelBtn} onClick={() => setEditingDays(false)}>취소</button>
            <button className={styles.submitBtn} onClick={handleSaveDays}>저장</button>
          </div>
        </div>
      )}

      {detailLoading && <p className={styles.waitMsg}>불러오는 중...</p>}

      {!detailLoading && currentDetail?.status === "VOTING" && (
        <VotingView
          key={currentDetail.id}
          currentDetail={currentDetail}
          businessDates={openDates}
          confirmedSection={confirmedSection}
          myId={myId}
          isManagerOrAbove={isManagerOrAbove}
          isOwner={isOwner}
          onRefreshDetail={() => refreshDetail(currentDetail.id)}
          onUpdateWeekInfo={updateCachedWeekInfo}
          onError={showError}
        />
      )}

      {!detailLoading && currentDetail?.status === "CLOSED" && (
        <ClosedView
          key={currentDetail.id}
          currentDetail={currentDetail}
          businessDates={openDates}
          confirmedSection={confirmedSection}
          myId={myId}
          isManagerOrAbove={isManagerOrAbove}
          onRefreshDetail={() => refreshDetail(currentDetail.id)}
          onUpdateWeekInfo={handleReopened}
          onError={showError}
        />
      )}

      {!detailLoading && currentDetail?.status === "CONFIRMED" && (
        <ConfirmedView
          key={currentDetail.id}
          currentDetail={currentDetail}
          businessDates={businessDates}
          myId={myId}
          isManagerOrAbove={isManagerOrAbove}
          onRefreshDetail={() => refreshDetail(currentDetail.id)}
          onUpdateWeekInfo={handleReopened}
          onError={showError}
        />
      )}
    </div>
  );
}

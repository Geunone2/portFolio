/**
 * 카메라 이동 시간 모델
 *
 * 두 가지 이동이 있다.
 * - 정류장 간 이동(stop): 시작 → 입구 이동의 가속과 최고 속도를 정류장 이동에 그대로 쓴다.
 *   (가속 0.75초 → 최고 속도 → 감속 0.75초. 거리가 길면 최고 속도로 달리는 구간만 늘어난다.)
 *   예전에는 시간만 거리에 비례해 늘려서, 긴 이동일수록 출발이 느리게 느껴졌다.
 *   아주 먼 이동은 MAX_STOP_TRAVEL_SECONDS 를 넘지 않도록 최고 속도만 높인다. (가속·감속 시간은 그대로)
 * - 프로젝트 이동(project): 이동 시간 = 거리 ÷ 평균 속도. 짧은 이동은 최소 시간 아래로,
 *   많이 도는 이동은 회전 시간 아래로 줄이지 않고, 아주 긴 이동은 상한을 넘기지 않는다.
 */

/** 평균 속도 기본값(m/s). 시작 → 입구 이동의 평균 속도이며, 정류장 이동의 기준이다. 디자인 단계에서 눈으로 맞춘 값. */
export const DEFAULT_TRAVEL_SPEED = 3.5;
/** 이동 시간의 하한(초). 가까운 이동도 이 정도는 걸려야 이동으로 읽힌다. (프로젝트 이동) */
const MIN_TRAVEL_SECONDS = 1.4;
/** 이동 시간의 상한(초). (프로젝트 이동) */
const MAX_TRAVEL_SECONDS = 5;
/**
 * 정류장 이동 시간의 상한(초). 이 값이 없으면 가장 먼 이동(시작 ↔ 끝, 27.3m)이 4.65초 걸리므로
 * 4.5초에서는 그 이동만 줄어든다. (3초로 두면 먼 이동 6개 구간이 줄지만 최고 속도가 12m/s 까지 올라 너무 빨랐다.)
 * 가속·감속 시간(2 × STOP_RAMP_SECONDS)보다 커야 한다.
 */
const MAX_STOP_TRAVEL_SECONDS = 4.5;
/** 회전 시간: 기본 0.6초 + 라디안당 0.35초 (180° ≈ 1.7초) */
const TURN_BASE_SECONDS = 0.6;
const TURN_SECONDS_PER_RADIAN = 0.35;
/** 이징(2차 가감속)의 최고 속도는 평균 속도의 2배다. */
const PEAK_SPEED_FACTOR = 2;
/** 정류장 이동의 가속/감속 시간(초). 시작 → 입구(5.3m, 평균 3.5m/s = 1.5초)의 절반이다. */
const STOP_RAMP_SECONDS = 0.75;
/** 정류장 이동에서 시선이 진행 방향에서 이 각도(rad)보다 더 벗어나 있으면(등지고 있으면) 먼저 돌아선다. */
export const TURN_AROUND_THRESHOLD = Math.PI / 3;
/**
 * 돌아서 걷는 이동의 최소 거리(m). 이보다 짧은 이동(About ↔ 입구/시작)은 돌아설 만큼 걷지 않으므로
 * 걸으면서 목적지 시선으로 그대로 돈다.
 */
export const TURN_AROUND_MIN_DISTANCE = 4.5;

export function turnSeconds(angle: number): number {
    return TURN_BASE_SECONDS + angle * TURN_SECONDS_PER_RADIAN;
}

/**
 * 프로젝트 이동 시간.
 * @param distance 이동 거리(m)
 * @param turnAngle 시선이 도는 총 각도(rad)
 * @param averageSpeed 평균 속도(m/s)
 */
export function travelSeconds(distance: number, turnAngle: number, averageSpeed: number): number {
    const seconds = Math.max(distance / Math.max(averageSpeed, 0.1), MIN_TRAVEL_SECONDS, turnSeconds(turnAngle));
    return Math.min(seconds, MAX_TRAVEL_SECONDS);
}

interface StopTravelPlan {
    /** 이동만 보았을 때의 시간(초) */
    seconds: number;
    /** 시간 진행도(0..1) → 이동 진행도(0..1). 가속 → 등속 → 감속 */
    ease: (x: number) => number;
    /** 가장 빠를 때의 속도(m/s) */
    topSpeed: number;
}

/**
 * 정류장 간 이동 계획. 가속·감속 시간은 항상 STOP_RAMP_SECONDS, 최고 속도는 평균 속도의 2배다.
 * 거리가 가속+감속에 필요한 거리(최고 속도 × 가속 시간)보다 짧으면 최고 속도까지 오르지 못하고 바로 감속한다.
 * 기준 이동(시작 → 입구, 5.3m)은 평균 3.5m/s에서 예전 power1.inOut 과 같다.
 * 이렇게 계산한 시간이 MAX_STOP_TRAVEL_SECONDS 를 넘는 먼 이동은 가속·감속 시간을 그대로 두고 최고 속도만 높여
 * 상한에 맞춘다. 상한 이하인 이동은 위 계산 그대로다.
 */
export function stopTravelPlan(distance: number, averageSpeed: number): StopTravelPlan {
    const total = Math.max(distance, 1e-6);
    const peak = PEAK_SPEED_FACTOR * Math.max(averageSpeed, 0.1);
    let accel = peak / STOP_RAMP_SECONDS;
    let ramp = Math.min(STOP_RAMP_SECONDS, Math.sqrt(total / accel));
    let topSpeed = accel * ramp;
    let cruiseSeconds = Math.max(total - accel * ramp * ramp, 0) / topSpeed;
    if (2 * ramp + cruiseSeconds > MAX_STOP_TRAVEL_SECONDS) {
        // 거리 = 최고 속도 × (가속 시간 + 등속 시간) 이므로 등속 시간을 상한에서 정하고 최고 속도를 거꾸로 구한다.
        ramp = STOP_RAMP_SECONDS;
        cruiseSeconds = MAX_STOP_TRAVEL_SECONDS - 2 * ramp;
        topSpeed = total / (ramp + cruiseSeconds);
        accel = topSpeed / ramp;
    }
    const rampDistance = 0.5 * accel * ramp * ramp;
    const seconds = 2 * ramp + cruiseSeconds;
    const ease = (x: number) => {
        if (x <= 0) return 0;
        if (x >= 1) return 1;
        const t = x * seconds;
        if (t < ramp) return (0.5 * accel * t * t) / total;
        if (t < ramp + cruiseSeconds) return (rampDistance + topSpeed * (t - ramp)) / total;
        const remaining = seconds - t;
        return (total - 0.5 * accel * remaining * remaining) / total;
    };
    return {seconds, ease, topSpeed};
}

interface TurnWindows {
    /** 이 진행도(0..1)까지 진행 방향으로 돌아선다 */
    alignEnd: number;
    /** 이 진행도부터 목적지 시선으로 돌린다 (1이면 돌리지 않음) */
    turnStart: number;
}

/**
 * 진행 방향을 등지고 출발하는 이동의 시선 일정: 처음에 진행 방향으로 돌아서고, 걷는 동안은 진행 방향을 보고,
 * 도착 직전에 목적지 시선으로 돈다. 이동 시간이 모자라면 두 회전이 시간을 나눠 쓴다(걷는 동안 보는 구간이 줄어든다).
 */
export function turnWindows(alignAngle: number, turnAngle: number, seconds: number): TurnWindows {
    const align = alignAngle > 0.02 ? turnSeconds(alignAngle) : 0;
    const turn = turnAngle > 0.02 ? turnSeconds(turnAngle) : 0;
    const scale = align + turn > seconds ? seconds / (align + turn) : 1;
    return {alignEnd: (align * scale) / seconds, turnStart: 1 - (turn * scale) / seconds};
}

const easeInOut = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u));

/** x(0..1, 시간 진행도)에서의 시선 방향(yaw). turnWindows 일정을 따른다. */
export function windowedYaw(x: number, startYaw: number, walkYaw: number, endYaw: number, {alignEnd, turnStart}: TurnWindows): number {
    if (x < alignEnd) return startYaw + (walkYaw - startYaw) * easeInOut(x / alignEnd);
    if (x < turnStart) return walkYaw;
    const span = 1 - turnStart;
    return walkYaw + (endYaw - walkYaw) * (span < 1e-6 ? 1 : easeInOut((x - turnStart) / span));
}

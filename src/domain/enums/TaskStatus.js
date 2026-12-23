export const TaskStatus = Object.freeze({
    PENDING: "pending",
    IN_PROGRESS: "in_progress",
    COMPLETED: "completed"
});

export function isValidTaskStatus(status) {
    return Object.values(TaskStatus).includes(status);
}
export const TaskPriority = Object.freeze({
    LOW: "low",
    MEDIUM: "medium",
    HIGH: "high"
})

//ENUM('baixa', 'média', 'alta')

export function isValidTaskPriority(priority) {
    return Object.values(TaskPriority).includes(priority);
}
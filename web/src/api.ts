export async function api<T>(path: string, method = "GET", body?: object): Promise<T> {
  const options: RequestInit = { method }
  if (body) {
    options.headers = { "Content-Type": "application/json" }
    options.body = JSON.stringify(body)
  }
  const response = await fetch(`/api${path}`, options)
  if (!response.ok) throw new Error(`${method} ${path} failed (${response.status})`)
  return (response.status === 204 ? undefined : await response.json()) as T
}

const labelColors = ["#0079bf", "#a35ccc", "#d9730d", "#c9377a", "#2e8b57", "#5e6c84"]

export const projectColor = (id: number) => labelColors[id % labelColors.length]

export const formatDate = (date: string) => date.split("-").reverse().join("/")

export function dueClass(date: string, done: boolean) {
  if (done) return "due met"
  return date < new Date().toLocaleDateString("en-CA") ? "due late" : "due soon"
}

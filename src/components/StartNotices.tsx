import { useState, type ComponentProps } from 'react'
import { BroadcastBanner } from './BroadcastBanner'
import { WindchillReminder } from './WindchillReminder'

// The notices at the top of every page, loaded on demand in one file (NFR-08): the broadcasts and the Windchill reminder.
// onShown: one of their start pop-ups is open.
export function StartNotices({ onShown, reminder, ...banner }: ComponentProps<typeof BroadcastBanner> & { onShown: (open: boolean) => void; reminder: Omit<ComponentProps<typeof WindchillReminder>, 'waiting' | 'onShown' | 'git'> & Pick<ComponentProps<typeof WindchillReminder>, 'git'> }) {
  const [task, setTask] = useState(false)
  const [upload, setUpload] = useState(false)
  return <><BroadcastBanner {...banner} onShown={(open) => { setTask(open); onShown(open || upload) }} /><WindchillReminder {...reminder} waiting={banner.waiting || task} onShown={(open) => { setUpload(open); onShown(open || task) }} /></>
}

// CON-272, CON-276: windchill-reminder.json and the guide's pictures (windchill-guide/<hash>.jpg) in the Git data
// repository. Loaded on demand. Read by everyone with Git storage; written only with the right to import Windchill
// exports, never in View as or with the sample.
import { assertCanImportWindchill } from './accessSave'
import { deleteFile, fileSha, readBinaryFile, siblingConfig, writeBinaryFile, type GitConfig } from './gitStorage'
import { guideFolder, isPictureName, mergeReminderText, pictureName, reminderFile } from './windchillReminder'
import type { GitTracking } from './useGitTracking'
import type { GitSaveQueue } from './useGitSaveQueue'

export const maxPictureBytes = 2_000_000
const isJpeg = (bytes: Uint8Array) => bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff

export function windchillGuideStore({ config, token, isSample, trackRead, queueText }: { config: GitConfig; token: string; isSample: boolean } & Pick<GitTracking, 'trackRead'> & Pick<GitSaveQueue, 'queueText'>) {
  const target = siblingConfig(config, reminderFile)
  const picture = (name: string) => { if (!isPictureName(name)) throw new Error('Not a picture of the Windchill guide.'); return siblingConfig(config, `${guideFolder}/${name}`) }
  const check = () => { if (isSample) throw new Error('Synthetic sample data is loaded. Saving to Git is disabled.'); assertCanImportWindchill() }
  return {
    read: () => trackRead(target, token),
    save: (text: string, message: string) => { check(); return queueText(target, token, text, message, mergeReminderText) },
    readPicture: async (name: string) => {
      const bytes = await readBinaryFile(picture(name), token)
      if (!bytes || !isJpeg(bytes) || bytes.length > maxPictureBytes) throw new Error('This picture is not in Git or cannot be shown.')
      return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' })
    },
    savePicture: async (bytes: Uint8Array) => {
      check()
      if (!isJpeg(bytes) || bytes.length > maxPictureBytes) throw new Error('The picture is too large. Crop it and add it again.')
      const name = await pictureName(bytes), file = picture(name)
      if (!(await fileSha(file, token))) await writeBinaryFile(file, token, bytes, null, 'Windchill guide: add a picture')
      return name
    },
    removePicture: async (name: string) => { check(); await deleteFile(picture(name), token, 'Windchill guide: remove a picture') },
  }
}
export type WindchillGuideStore = ReturnType<typeof windchillGuideStore>

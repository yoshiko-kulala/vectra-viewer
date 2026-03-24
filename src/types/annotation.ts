export type AttachmentType = 'text' | 'pdf'

export type Annotation = {
  id: string
  title: string
  description: string
  position: {
    x: number
    y: number
    z: number
  }
  attachment?: {
    type: AttachmentType
    path: string
  }
}

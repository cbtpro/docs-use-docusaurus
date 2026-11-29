import { useEffect, useId, useRef, useState, type DragEvent } from 'react'
import { Button, Empty, Image, Select, Space, Tag } from 'antd'
import useBaseUrl from '@docusaurus/useBaseUrl'
import CompareDemo from './CompareDemo'
import styles from './ImageCategoryUploadDemo.module.css'

const categories = ['封面图', '详情图', '补充图'] as const
type Category = (typeof categories)[number]
type Photo = { id: string; name: string; src: string; category?: Category }

function UploadAndCategorize({ batch }: { batch: boolean }) {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [dragging, setDragging] = useState<string>()
  const [target, setTarget] = useState<Category>()
  const [feedback, setFeedback] = useState('')
  const nextId = useRef(0)
  const objectUrls = useRef(new Set<string>())
  const picker = useRef<HTMLInputElement>(null)
  const pickerCategory = useRef<Category | undefined>(undefined)
  const dragType = `application/x-category-photo-${useId().replace(/[^a-z0-9-]/gi, '')}`
  const logo = useBaseUrl('/img/docusaurus.png')
  const cover = useBaseUrl('/img/docusaurus-social-card.jpg')

  useEffect(() => {
    const urls = objectUrls.current
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
      urls.clear()
    }
  }, [])

  function selectFiles(category?: Category) {
    pickerCategory.current = category
    picker.current?.click()
  }

  function addFiles(files: File[]) {
    const accepted = files.filter((file) => file.type.startsWith('image/'))
    const added = accepted.map((file) => {
      const src = URL.createObjectURL(file)
      objectUrls.current.add(src)
      return { id: String(++nextId.current), name: file.name, src, category: pickerCategory.current }
    })
    setPhotos((current) => [...current, ...added])
    const rejected = files.length - added.length
    setFeedback(`已添加 ${added.length} 张图片。${rejected ? `已跳过 ${rejected} 个非图片文件。` : ''}`)
  }

  function addSamples() {
    const samples = [
      { id: String(++nextId.current), name: '网站封面.jpg', src: cover },
      { id: String(++nextId.current), name: '产品标识.png', src: logo },
    ]
    setPhotos((current) => [...current, ...samples])
    setFeedback('已添加 2 张样例图片。')
  }

  function movePhoto(id: string, category: Category) {
    setPhotos((current) => current.map((photo) => photo.id === id ? { ...photo, category } : photo))
    setFeedback(`已将「${photos.find((photo) => photo.id === id)?.name}」移到${category}。`)
  }

  function endDrag() {
    setDragging(undefined)
    setTarget(undefined)
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>, category: Category) {
    if (!event.dataTransfer.types.includes(dragType)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setTarget(category)
  }

  function handleDrop(event: DragEvent<HTMLDivElement>, category: Category) {
    if (!event.dataTransfer.types.includes(dragType)) return
    event.preventDefault()
    const id = event.dataTransfer.getData(dragType)
    if (id === dragging) movePhoto(id, category)
    endDrag()
  }

  function gallery(items: Photo[]) {
    return (
      <div className={styles.gallery}>
        {items.map((photo) => (
          <div className={styles.photo} key={photo.id}>
            <div
              className={batch ? styles.draggable : undefined}
              draggable={batch}
              onDragStart={batch ? (event) => {
                event.dataTransfer.setData(dragType, photo.id)
                event.dataTransfer.effectAllowed = 'move'
                setDragging(photo.id)
              } : undefined}
              onDragEnd={endDrag}
            >
              <Image
                className={styles.thumbnail}
                src={photo.src}
                alt={photo.name}
                draggable={false}
                width="100%"
              />
            </div>
            <div className={styles.filename}>{photo.name}</div>
            {batch && (
              <Select<Category>
                size="small"
                className={styles.select}
                aria-label={`设置 ${photo.name} 的分类`}
                placeholder="未分类"
                value={photo.category}
                options={categories.map((category) => ({ label: category, value: category }))}
                onChange={(category) => movePhoto(photo.id, category)}
              />
            )}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div>
      <input
        ref={picker}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          addFiles(Array.from(event.currentTarget.files ?? []))
          event.currentTarget.value = ''
        }}
      />
      {batch && (
        <div className={styles.toolbar}>
          <Space wrap>
            <Button type="primary" onClick={() => selectFiles()}>批量选择图片</Button>
            <Button onClick={addSamples}>载入样例图片</Button>
          </Space>
          {dragging && (
            <div className={styles.layer} aria-label="图片分类投放区">
              {categories.map((category) => (
                <div
                  key={category}
                  className={target === category ? styles.activeTarget : styles.dropTarget}
                  onDragOver={(event) => handleDragOver(event, category)}
                  onDragLeave={() => setTarget((current) => current === category ? undefined : current)}
                  onDrop={(event) => handleDrop(event, category)}
                >
                  {category}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <div className={styles.feedback} role="status">{feedback}</div>
      {batch && <Tag>未分类 {photos.filter((photo) => !photo.category).length} 张</Tag>}
      {batch && gallery(photos.filter((photo) => !photo.category))}
      {categories.map((category) => {
        const items = photos.filter((photo) => photo.category === category)
        return (
          <section key={category} aria-label={category} className={styles.category}>
            <Space wrap>
              <strong>{category}</strong>
              <Tag>{items.length} 张</Tag>
              {!batch && <Button size="small" onClick={() => selectFiles(category)}>选择{category}</Button>}
            </Space>
            {gallery(items)}
          </section>
        )
      })}
      {batch && !photos.length && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="请选择图片或载入样例" />}
    </div>
  )
}

export default function ImageCategoryUploadDemo() {
  return (
    <CompareDemo
      title="批量选图与拖拽分类"
      beforeHint="分别打开各分类的文件选择器"
      afterHint="拖动缩略图，在出现的分类投放区松手"
      before={<UploadAndCategorize key="per-category" batch={false} />}
      after={<UploadAndCategorize key="batch" batch />}
    />
  )
}

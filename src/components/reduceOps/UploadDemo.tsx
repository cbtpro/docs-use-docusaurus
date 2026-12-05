import { useRef, useState } from 'react'
import { Button, List, message, Tag } from 'antd'
import CompareDemo from './CompareDemo'

/** 改进前：只有按钮，点击弹出系统文件对话框 */
function UploadBefore() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<string[]>([])

  return (
    <>
      <Button onClick={() => inputRef.current?.click()}>选择文件</Button>
      <input
        ref={inputRef}
        type="file"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          const list = Array.from(e.target.files || []).map((f) => f.name)
          setFiles(list)
          e.target.value = ''
        }}
      />
      <FileList files={files} />
    </>
  )
}

/** 改进后：按钮 + 拖拽区，两种方式都能传 */
function UploadAfter() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<string[]>([])
  const [dragging, setDragging] = useState(false)
  const depthRef = useRef(0)

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault()
          depthRef.current += 1
          if (e.dataTransfer.types.includes('Files')) setDragging(true)
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => {
          depthRef.current -= 1
          if (depthRef.current === 0) setDragging(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          depthRef.current = 0
          setDragging(false)
          const list = Array.from(e.dataTransfer.files).map((f) => f.name)
          if (list.length) {
            setFiles(list)
            message.success(`已拖入 ${list.length} 个文件`)
          }
        }}
        style={{
          border: `1.5px dashed ${dragging ? '#1677ff' : '#d9d9d9'}`,
          background: dragging ? '#e6f4ff' : '#fafafa',
          padding: '32px',
          textAlign: 'center',
          cursor: 'pointer',
        }}
      >
        {dragging ? '松开以上传文件' : '点击选择，或将文件拖拽到此处'}
      </div>
      <input
        ref={inputRef}
        type="file"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          setFiles(Array.from(e.target.files || []).map((f) => f.name))
          e.target.value = ''
        }}
      />
      <FileList files={files} />
    </>
  )
}

function FileList({ files }: { files: string[] }) {
  if (!files.length) return null
  return (
    <List
      size="small"
      style={{ marginTop: 12 }}
      header={<span>已选文件</span>}
      dataSource={files}
      renderItem={(f) => (
        <List.Item>
          <Tag color="blue">{f}</Tag>
        </List.Item>
      )}
    />
  )
}

export default function UploadDemo() {
  return (
    <CompareDemo
      title="上传文件：按钮 vs 拖拽"
      before={<UploadBefore />}
      after={<UploadAfter />}
      desc="改进前只能点按钮唤起系统对话框；改进后把文件直接拖进虚线框即可上传，按钮保留作为备选。"
      beforeHint="点击按钮 → 系统对话框 → 找文件 → 确认"
      afterHint="直接拖文件进虚线框，或点击唤起对话框"
    />
  )
}

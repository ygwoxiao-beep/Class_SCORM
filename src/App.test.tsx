import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

function enterCreator() {
  fireEvent.click(screen.getByRole('button', { name: /新建/ }))
  const dialog = screen.getByRole('dialog', { name: '发布活动' })
  fireEvent.click(within(dialog).getByRole('button', { name: /精准练习/ }))
  expect(screen.getByRole('heading', { name: '从云盘选择课件' })).toBeInTheDocument()
}

describe('智能活动发布 Demo', () => {
  it('完成云盘创建、设置、预览和发布', () => {
    render(<App />)
    enterCreator()

    fireEvent.click(screen.getByRole('button', { name: /打开 ClassIn 云盘/ }))
    const cloudDialog = screen.getByRole('dialog', { name: '从云盘选择文件' })
    fireEvent.click(within(cloudDialog).getByRole('button', { name: /亡羊补牢/ }))
    fireEvent.click(within(cloudDialog).getByRole('button', { name: '导入' }))

    expect(screen.getByDisplayValue('亡羊补牢-Bloom版本')).toBeInTheDocument()
    const settings = screen.getByRole('complementary', { name: '活动设置' })
    expect(within(settings).getByText('当前时间 开始')).toBeInTheDocument()
    expect(within(settings).getByText('2026年1月12日 23:59 截止')).toBeInTheDocument()
    expect(within(settings).getByText('分数制(100分)')).toBeInTheDocument()
    expect(within(settings).getByText('人大附中高一二班·全员')).toBeInTheDocument()
    fireEvent.click(within(settings).getByRole('switch', { name: '允许活动结束后补交' }))
    fireEvent.click(within(settings).getByRole('button', { name: /答题限时/ }))
    fireEvent.click(within(settings).getByRole('option', { name: '30分钟' }))
    expect(within(settings).getByText('30分钟')).toBeInTheDocument()
    fireEvent.click(within(settings).getByRole('button', { name: '更多设置' }))
    expect(within(settings).queryByText('李老师')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '预览' }))
    expect(screen.getByRole('dialog', { name: '课件预览' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '退出预览' }))

    fireEvent.click(screen.getByRole('button', { name: '发布' }))
    const success = screen.getByRole('dialog', { name: '发布成功' })
    expect(within(success).getByRole('heading', { name: '发布成功' })).toBeInTheDocument()
    expect(within(success).getByText('活动开始后自动分享到班级社群')).toBeInTheDocument()
    expect(within(success).getByText('人大附2023级(3)班（本班）')).toBeInTheDocument()
    expect(within(success).getByText('更多分享方式')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '新课程' })).toBeInTheDocument()
    const created = screen.getByRole('button', { name: /亡羊补牢-Bloom版本/ })
    expect(created).toHaveClass('activity-row', 'is-created')
    expect(screen.getByText('11月03日 (周一) 英语任务').closest('article')).not.toHaveClass('is-created')
    expect(created).toHaveTextContent('智能活动')
    expect(created).toHaveTextContent('进行中')
    expect(created).toHaveTextContent('李老师')
    expect(created).toHaveTextContent('已参与 0/40')
    expect(screen.getByText('11月03日 (周一) 英语任务')).toBeInTheDocument()

    fireEvent.click(within(success).getByRole('heading', { name: '发布成功' }))
    expect(success).toBeInTheDocument()
    fireEvent.click(within(success).getByRole('button', { name: '分享' }))
    expect(screen.getByText('已分享到班级社群')).toBeInTheDocument()
    fireEvent.click(within(success).getByRole('button', { name: '复制链接' }))
    expect(screen.getByText('链接已复制')).toBeInTheDocument()
    fireEvent.click(within(success).getByRole('button', { name: '复制二维码海报' }))
    expect(screen.getByText('二维码海报已复制')).toBeInTheDocument()

    fireEvent.click(success.parentElement!)
    expect(screen.queryByRole('dialog', { name: '发布成功' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /亡羊补牢-Bloom版本/ })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /亡羊补牢-Bloom版本/ }))
    expect(screen.getByText('知识成长树')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '知识点成长树，绿色节点为已掌握，红色节点为薄弱，灰色节点为未诊断' })).toBeInTheDocument()
    expect(screen.getByText('数列与数表')).toBeInTheDocument()
    expect(screen.getByText('杨辉三角的边界与相邻和')).toBeInTheDocument()
    const practice = screen.getByRole('region', { name: '专项练习' })
    expect(within(practice).getByText('关卡 3：思维拓展')).toBeInTheDocument()
    expect(within(practice).getByText(/判别式避坑锦囊/)).toBeInTheDocument()
    expect(within(practice).getByRole('button', { name: '专项练习 ›' })).toBeInTheDocument()
    expect(screen.getByText('学生明细')).toBeInTheDocument()
    expect(screen.queryByText('智能体驱动布局')).not.toBeInTheDocument()
  })

  it('支持在线制作并生成活动', () => {
    render(<App />)
    enterCreator()
    fireEvent.click(screen.getByRole('button', { name: '新建任务' }))
    const dialog = screen.getByRole('dialog', { name: '在线制作课件' })
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: '生成牛顿定律互动课件' } })
    fireEvent.click(within(dialog).getByRole('button', { name: '生成课件' }))
    expect(screen.getByText('已生成 · 可编辑')).toBeInTheDocument()
  })

  it('在线制作浮窗可关闭', () => {
    render(<App />)
    enterCreator()
    fireEvent.click(screen.getByRole('button', { name: '新建任务' }))
    const dialog = screen.getByRole('dialog', { name: '在线制作课件' })
    expect(within(dialog).queryByRole('button', { name: '最小化' })).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: '最大化' })).not.toBeInTheDocument()
    expect(within(dialog).getByRole('textbox')).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole('button', { name: '关闭' }))
    expect(screen.queryByRole('dialog', { name: '在线制作课件' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '从云盘选择课件' })).toBeInTheDocument()
  })

  it('支持本地 SCORM 上传', () => {
    render(<App />)
    enterCreator()
    const input = screen.getByLabelText('上传 SCORM 文件')
    fireEvent.change(input, { target: { files: [new File(['demo'], '力学互动课.zip', { type: 'application/zip' })] } })
    expect(screen.getByDisplayValue('力学互动课')).toBeInTheDocument()
  })

  it('详情页可下拉切换智能体', () => {
    render(<App />)
    enterCreator()
    fireEvent.change(screen.getByLabelText('上传 SCORM 文件'), {
      target: { files: [new File(['demo'], '力学互动课.zip', { type: 'application/zip' })] },
    })
    fireEvent.click(screen.getByRole('button', { name: '发布' }))
    fireEvent.click(within(screen.getByRole('dialog', { name: '发布成功' })).getByRole('button', { name: '关闭发布成功' }))
    fireEvent.keyDown(screen.getByRole('button', { name: /力学互动课/ }), { key: 'Enter' })

    fireEvent.click(screen.getByRole('button', { name: '通用智能体' }))
    const menu = screen.getByRole('menu', { name: '切换智能体' })
    expect(within(menu).getByRole('menuitemradio', { name: '数理诊断' })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitemradio', { name: '语言诊断' })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitemradio', { name: '学情诊断' })).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('menu', { name: '切换智能体' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '通用智能体' }))
    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole('menu', { name: '切换智能体' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '通用智能体' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: '数理诊断' }))
    expect(screen.getByRole('button', { name: '数理诊断' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('heading', { name: '数理知识诊断' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '知识成长树' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: '专项练习' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '数理诊断' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: '语言诊断' }))
    expect(screen.getByRole('region', { name: '语言能力诊断' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '语言诊断' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: '学情诊断' }))
    expect(screen.getByRole('region', { name: '学情分层诊断' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '学情诊断' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: '通用智能体' }))
    expect(screen.getByRole('heading', { name: '知识成长树' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: '专项练习' })).toBeInTheDocument()
  })

  it('可通过手动添加对话生成动态数据看板', () => {
    render(<App />)
    enterCreator()
    fireEvent.change(screen.getByLabelText('上传 SCORM 文件'), {
      target: { files: [new File(['demo'], '力学互动课.zip', { type: 'application/zip' })] },
    })
    fireEvent.click(screen.getByRole('button', { name: '发布' }))
    fireEvent.click(within(screen.getByRole('dialog', { name: '发布成功' })).getByRole('button', { name: '关闭发布成功' }))
    fireEvent.click(screen.getByRole('button', { name: /力学互动课/ }))

    fireEvent.click(screen.getByRole('button', { name: '通用智能体' }))
    const menu = screen.getByRole('menu', { name: '切换智能体' })
    const menuButtons = menu.querySelectorAll('button')
    expect(menuButtons[menuButtons.length - 1]).toHaveTextContent('手动添加')
    fireEvent.click(within(menu).getByRole('menuitem', { name: '手动添加' }))

    const builder = screen.getByRole('complementary', { name: 'AI 构建对话' })
    const shortcuts = within(builder).getByRole('navigation', { name: '快捷智能体' })
    expect(within(shortcuts).getByRole('button', { name: '通用智能体' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(shortcuts).getByRole('button', { name: '数理诊断' })).toBeInTheDocument()
    expect(within(shortcuts).getByRole('button', { name: '语言诊断' })).toBeInTheDocument()
    expect(within(shortcuts).getByRole('button', { name: '学情诊断' })).toBeInTheDocument()
    expect(within(shortcuts).queryByRole('button', { name: '手动添加' })).not.toBeInTheDocument()

    fireEvent.click(within(shortcuts).getByRole('button', { name: '数理诊断' }))
    expect(screen.getByRole('heading', { name: '数理知识诊断' })).toBeInTheDocument()
    expect(within(shortcuts).getByRole('button', { name: '数理诊断' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(within(shortcuts).getByRole('button', { name: '通用智能体' }))

    expect(within(builder).getByText('预制提问')).toBeInTheDocument()
    const preset = within(builder).getByRole('button', { name: /学生排名和试题正确率可视化表/ })

    fireEvent.change(within(builder).getByRole('textbox', { name: '页面需求' }), { target: { value: '做个时钟' } })
    fireEvent.click(within(builder).getByRole('button', { name: '发送' }))
    expect(within(builder).getByText(/可以说得再具体一点/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '知识成长树' })).toBeInTheDocument()

    fireEvent.click(preset)
    expect(screen.getByRole('tab', { name: '学生排名' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: '试题正确率可视化表' })).toBeInTheDocument()
    expect(screen.getByText('林子轩')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '数据看板', expanded: false })).toHaveAttribute('aria-expanded', 'false')
    expect(within(shortcuts).getByRole('button', { name: '数据看板' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('tab', { name: '试题正确率可视化表' }))
    const accuracy = screen.getByRole('table', { name: '试题正确率' })
    expect(within(accuracy).getByText('碰撞后速度计算')).toBeInTheDocument()
    expect(within(accuracy).getByText('58%')).toBeInTheDocument()

    fireEvent.change(within(builder).getByRole('textbox', { name: '页面需求' }), { target: { value: '只看学生排名' } })
    fireEvent.click(within(builder).getByRole('button', { name: '发送' }))
    expect(screen.getByRole('tab', { name: '学生排名' })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: '试题正确率可视化表' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '学生排名', expanded: false })).toBeInTheDocument()
    expect(within(shortcuts).getByRole('button', { name: '学生排名' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(within(builder).getByRole('button', { name: '关闭构建对话' }))
    expect(screen.queryByRole('complementary', { name: 'AI 构建对话' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '学生排名' }))
    const reopened = screen.getByRole('menu', { name: '切换智能体' })
    expect(reopened.querySelectorAll('button')[reopened.querySelectorAll('button').length - 1]).toHaveTextContent('手动添加')
    fireEvent.click(within(reopened).getByRole('menuitemradio', { name: '通用智能体' }))
    expect(screen.getByRole('heading', { name: '知识成长树' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '通用智能体' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: '学生排名' }))
    expect(screen.getByRole('tab', { name: '学生排名' })).toBeInTheDocument()
    expect(screen.getByText('林子轩')).toBeInTheDocument()
  })

  it('无活动时发布按钮一直显示并引导添加智能活动', () => {
    render(<App />)
    enterCreator()

    fireEvent.click(screen.getByRole('button', { name: '发布' }))
    const guide = screen.getByRole('dialog', { name: '添加智能活动' })
    expect(within(guide).getByRole('heading', { name: '请先添加智能活动' })).toBeInTheDocument()
    expect(within(guide).getByText(/请先通过云盘选择或在线制作/)).toBeInTheDocument()

    fireEvent.click(within(guide).getByRole('button', { name: '去添加' }))
    expect(screen.queryByRole('dialog', { name: '添加智能活动' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '在线制作' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '发布' }))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: '添加智能活动' })).not.toBeInTheDocument()
  })

  it('发布成功后主页保留新活动，Escape 可关闭弹窗', () => {
    render(<App />)
    enterCreator()
    fireEvent.change(screen.getByLabelText('上传 SCORM 文件'), {
      target: { files: [new File(['demo'], '力学互动课.zip', { type: 'application/zip' })] },
    })
    fireEvent.click(screen.getByRole('button', { name: '发布' }))
    expect(screen.getByRole('dialog', { name: '发布成功' })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: '发布成功' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '新课程' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /力学互动课/ })).toHaveClass('activity-row', 'is-created')
    expect(screen.getByText('11月03日 (周一) 英语任务')).toBeInTheDocument()
  })

  it('可从右侧操作列表进入学生报告', () => {
    render(<App />)
    enterCreator()
    fireEvent.change(screen.getByLabelText('上传 SCORM 文件'), {
      target: { files: [new File(['demo'], '力学互动课.zip', { type: 'application/zip' })] },
    })
    fireEvent.click(screen.getByRole('button', { name: '发布' }))
    fireEvent.click(within(screen.getByRole('dialog', { name: '发布成功' })).getByRole('button', { name: '关闭发布成功' }))
    fireEvent.click(screen.getByRole('button', { name: /力学互动课/ }))

    const studentTable = screen.getByRole('table', { name: '学生明细' })
    expect(within(studentTable).getAllByRole('columnheader').map((header) => header.textContent)).toContain('操作')
    expect(within(studentTable).getAllByRole('button', { name: /查看.+的报告/ })).toHaveLength(4)
    expect(screen.queryByRole('complementary', { name: '操作列表' })).not.toBeInTheDocument()
    expect(screen.getByText('等差数列的概念').closest('g')).toHaveClass('is-undiagnosed')
    expect(screen.getByText('杨辉三角的边界与相邻和').closest('g')).toHaveClass('is-weak')

    fireEvent.click(within(studentTable).getByRole('button', { name: '查看陈若木的报告' }))
    expect(screen.getByRole('region', { name: '陈若木的学习报告' })).toBeInTheDocument()

    const ops = screen.getByRole('complementary', { name: '操作列表' })
    expect(within(ops).getAllByRole('button', { name: /查看.+的报告/ })).toHaveLength(6)

    fireEvent.click(within(ops).getByRole('button', { name: '查看何安然的报告' }))
    const heReport = screen.getByRole('region', { name: '何安然的学习报告' })
    expect(within(heReport).getByRole('heading', { name: '学习总结' })).toBeInTheDocument()
    expect(within(heReport).getByRole('heading', { name: '知识成长树' })).toBeInTheDocument()
    expect(within(heReport).getByRole('heading', { name: '试题详情' })).toBeInTheDocument()
    expect(within(heReport).getByText(/先重做概念判断和相邻项关系/)).toBeInTheDocument()
    expect(within(heReport).getByText('是等比数列，公比为 4')).toBeInTheDocument()
    expect(within(heReport).getAllByText('参考答案')).toHaveLength(5)
    expect(within(heReport).getAllByText('学生作答')).toHaveLength(5)
    expect(within(heReport).getByText('等差数列的概念').closest('g')).toHaveClass('is-weak')
    expect(within(ops).getByRole('listitem', { current: true })).toHaveTextContent('何安然')

    fireEvent.click(within(ops).getByRole('button', { name: '查看林子轩的报告' }))
    const linReport = screen.getByRole('region', { name: '林子轩的学习报告' })
    expect(within(linReport).getByText(/当前短板集中在杨辉三角/)).toBeInTheDocument()
    expect(within(linReport).getByText('等差数列的概念').closest('g')).toHaveClass('is-mastered')
    expect(within(linReport).getByText('等于下一行的最后一项')).toBeInTheDocument()
    expect(within(linReport).getByText('杨辉三角的边界与相邻和').closest('g')).toHaveClass('is-weak')

    fireEvent.click(within(linReport).getByRole('button', { name: '返回活动分析' }))
    expect(screen.queryByRole('region', { name: '林子轩的学习报告' })).not.toBeInTheDocument()
    expect(screen.queryByRole('complementary', { name: '操作列表' })).not.toBeInTheDocument()
    expect(screen.getByText('学生明细')).toBeInTheDocument()
    expect(screen.getByText('等差数列的概念').closest('g')).toHaveClass('is-undiagnosed')
  })

  it('删除已生成活动后回到选择方式', () => {
    render(<App />)
    enterCreator()
    fireEvent.click(screen.getByRole('button', { name: /打开 ClassIn 云盘/ }))
    const cloudDialog = screen.getByRole('dialog', { name: '从云盘选择文件' })
    fireEvent.click(within(cloudDialog).getByRole('button', { name: '导入' }))
    expect(screen.getByRole('button', { name: '预览' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '删除活动' }))
    expect(screen.getByRole('heading', { name: '从云盘选择课件' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '预览' })).not.toBeInTheDocument()
  })

  it('可关闭新建弹窗并从创建页返回', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /新建/ }))
    fireEvent.click(within(screen.getByRole('dialog', { name: '发布活动' })).getByRole('button', { name: '关闭发布活动' }))
    expect(screen.queryByRole('dialog', { name: '发布活动' })).not.toBeInTheDocument()
    enterCreator()
    fireEvent.click(screen.getAllByRole('button')[0])
    expect(screen.getByRole('heading', { name: '新课程' })).toBeInTheDocument()
  })
})

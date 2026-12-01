import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import EbUpload from '../src/components/upload/index.vue'

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms))

function makeFiles() {
  return [{ uid: 1, name: 'a.txt', size: 1, status: 'ready', percentage: 0, raw: new File(['x'], 'a.txt') }]
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

class MockXHR {
  static instances = []
  constructor() {
    this.upload = {}
    this.status = 200
    this.response = 'ok'
    this.headers = {}
    MockXHR.instances.push(this)
  }
  open(method, url) {
    this.method = method
    this.url = url
  }
  setRequestHeader(k, v) {
    this.headers[k] = v
  }
  send(body) {
    this.body = body
  }
  abort() {
    this.onabort?.()
  }
}

describe('EbUpload 自定义请求与进度', () => {
  it('默认 XHR：progress 事件与 success 收口', async () => {
    MockXHR.instances = []
    vi.stubGlobal('XMLHttpRequest', MockXHR)
    const wrapper = mount(EbUpload, {
      props: { action: '/upload', autoUpload: false, fileList: makeFiles() },
    })
    wrapper.vm.submit()
    await nextTick()
    const xhr = MockXHR.instances[0]
    expect(xhr.method).toBe('POST')
    expect(xhr.url).toBe('/upload')

    const event = { lengthComputable: true, loaded: 40, total: 100 }
    xhr.upload.onprogress(event)
    const progress = wrapper.emitted('progress')
    expect(progress[0][0]).toBe(40)
    expect(progress[0][1].name).toBe('a.txt')
    expect(progress[0][3]).toBe(event)

    xhr.onload()
    await nextTick()
    expect(wrapper.emitted('success')[0][0]).toBe('ok')
    expect(wrapper.props('fileList')[0].status).toBe('success')
    expect(wrapper.props('fileList')[0].percentage).toBe(100)
    wrapper.unmount()
  })

  it('http-request：拿到请求参数，onProgress/onSuccess 走同一事件', async () => {
    const httpRequest = vi.fn(({ onProgress, onSuccess }) => {
      onProgress(30)
      onSuccess({ url: 'https://cdn.example.com/a.txt' })
      return {}
    })
    const wrapper = mount(EbUpload, {
      props: {
        action: '/upload',
        autoUpload: false,
        fileList: makeFiles(),
        headers: { Authorization: 'Bearer t' },
        data: { dir: 'docs' },
        httpRequest,
      },
    })
    wrapper.vm.submit()
    await nextTick()
    const options = httpRequest.mock.calls[0][0]
    expect(options.action).toBe('/upload')
    expect(options.filename).toBe('file')
    expect(options.headers.Authorization).toBe('Bearer t')
    expect(options.data.dir).toBe('docs')
    expect(options.file.name).toBe('a.txt')
    expect(wrapper.emitted('progress')[0][0]).toBe(30)
    expect(wrapper.emitted('success')[0][0]).toEqual({ url: 'https://cdn.example.com/a.txt' })
    wrapper.unmount()
  })

  it('http-request 返回 Promise：resolve 即成功', async () => {
    const wrapper = mount(EbUpload, {
      props: {
        action: '/upload',
        autoUpload: false,
        fileList: makeFiles(),
        httpRequest: () => Promise.resolve('done'),
      },
    })
    wrapper.vm.submit()
    await wait()
    expect(wrapper.emitted('success')[0][0]).toBe('done')
    wrapper.unmount()
  })

  it('选择文件后上传成功，列表项切到 is-success', async () => {
    const wrapper = mount(EbUpload, {
      props: {
        action: '/upload',
        httpRequest: ({ onSuccess }) => {
          onSuccess('ok')
          return {}
        },
      },
      attachTo: document.body,
    })
    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', {
      value: [new File(['x'], 'a.txt')],
      configurable: true,
    })
    await input.trigger('change')
    await wait()
    const item = wrapper.find('.eb-upload-list__item')
    expect(item.classes()).toContain('is-success')
    expect(item.find('.eb-upload-list__item-progress').exists()).toBe(false)
    wrapper.unmount()
  })

  it('abort(file) 转调自定义请求的 abort', async () => {
    const abort = vi.fn()
    const wrapper = mount(EbUpload, {
      props: {
        action: '/upload',
        autoUpload: false,
        fileList: makeFiles(),
        httpRequest: () => ({ abort }),
      },
    })
    wrapper.vm.submit()
    await nextTick()
    wrapper.vm.abort(wrapper.props('fileList')[0])
    expect(abort).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
})

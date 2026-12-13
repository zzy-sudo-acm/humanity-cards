import { useEffect, useState, type ComponentType } from 'react';

// Share a single import across hover, touch and render. Failed requests remain retryable.
export function deferredView<P extends object>(load: () => Promise<ComponentType<P>>) {
  let ready: ComponentType<P> | undefined;
  let pending: Promise<void> | undefined;

  function preload() {
    return pending ??= load().then(component => {
      ready = component;
    }, () => {
      pending = undefined;
    });
  }

  function View(props: P) {
    const [status, setStatus] = useState(ready ? 'ready' : 'loading');
    useEffect(() => {
      if (status !== 'loading') return;
      let active = true;
      void preload().then(() => {
        if (active) setStatus(ready ? 'ready' : 'failed');
      });
      return () => { active = false; };
    }, [status]);

    const Component = ready;
    if (Component) return <Component {...props} />;
    if (status === 'failed') {
      return <button type="button" onClick={() => setStatus('loading')}>加载失败，点击重试</button>;
    }
    return <span role="status" className="m-auto text-sm text-[#6d6253]">加载中…</span>;
  }
  return Object.assign(View, { preload });
}

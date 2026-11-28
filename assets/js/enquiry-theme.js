// Keep the vendor's validation and submission logic intact. Only add layout classes
// inside its open shadow root, where the page stylesheet cannot reach.
(() => {
  const host = document.querySelector('[data-eduleap-widget="true"]');
  if (!host) return;

  const titleText = 'Enquire Now';
  const subtitleText = host.dataset.subtitle;
  const controlSelector = 'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]),select,textarea';
  const themeId = 'geu-enquiry-theme';
  const themeCSS = `
    .geu-widget-native-header,.geu-widget-native-copy{display:none!important}
    .geu-field-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:14px 12px!important;align-items:start}
    .geu-field-grid>.geu-field{grid-column:auto!important}
    .geu-field-grid>:not(.geu-field){grid-column:1/-1!important}
    .geu-field{min-width:0!important;max-width:none!important;width:100%!important;margin:0!important}
    .geu-field input,.geu-field select,.geu-field textarea{box-sizing:border-box;max-width:100%!important}
    @media(max-width:560px){.geu-field-grid{grid-template-columns:minmax(0,1fr)!important}}
  `;

  function cleanText(element) {
    return element.textContent.replace(/\s+/g, ' ').trim();
  }

  function hideNativeHeader(root) {
    const candidates = root.querySelectorAll('h1,h2,h3,h4,p,span,div');
    const title = Array.from(candidates).find(element => cleanText(element) === titleText);
    if (!title) return;

    let parent = title.parentElement;
    while (parent && parent !== host) {
      if (cleanText(parent).includes(subtitleText) && !parent.querySelector('input,select,textarea,form')) {
        parent.classList.add('geu-widget-native-header');
        return;
      }
      parent = parent.parentElement;
    }

    title.classList.add('geu-widget-native-copy');
    const subtitle = Array.from(candidates).find(element => cleanText(element) === subtitleText);
    if (subtitle) subtitle.classList.add('geu-widget-native-copy');
  }

  function arrangeFields(root) {
    root.querySelectorAll('.geu-field,.geu-field-grid').forEach(element => {
      element.classList.remove('geu-field', 'geu-field-grid');
    });
    const controls = Array.from(root.querySelectorAll(controlSelector))
      .filter(element => element.getClientRects().length > 0);
    if (!controls.some(element => element.tagName === 'SELECT')) {
      controls.push(...Array.from(root.querySelectorAll('[role="combobox"],[aria-haspopup="listbox"]'))
        .filter(element => element.getClientRects().length > 0));
    }
    const groups = new Map();

    for (const control of controls) {
      let field = control;
      while (field.parentElement && field.parentElement !== host &&
             controls.filter(element => field.parentElement.contains(element)).length === 1) {
        field = field.parentElement;
      }
      if (!field.parentElement) continue;
      field.classList.add('geu-field');
      const siblings = groups.get(field.parentElement) || new Set();
      siblings.add(field);
      groups.set(field.parentElement, siblings);
    }

    for (const [parent, fields] of groups) {
      if (fields.size > 1) parent.classList.add('geu-field-grid');
    }
  }

  function applyTheme(root) {
    if (!root.querySelector(`#${themeId}`)) {
      const style = document.createElement('style');
      style.id = themeId;
      style.textContent = themeCSS;
      root.appendChild(style);
    }
    hideNativeHeader(root);
    arrangeFields(root);
  }

  let observedRoot;
  let observer;
  function findRoot() {
    if (host.shadowRoot) return host.shadowRoot;
    for (const element of host.querySelectorAll('*')) {
      if (element.shadowRoot) return element.shadowRoot;
    }
    return host.querySelector('form') ? host : null;
  }

  function connect() {
    const root = findRoot();
    if (!root) return false;
    if (root !== observedRoot) {
      observer?.disconnect();
      observedRoot = root;
      observer = new MutationObserver(() => applyTheme(root));
      observer.observe(root, {childList: true, subtree: true});
    }
    applyTheme(root);
    return root !== host;
  }

  let attempts = 0;
  const timer = window.setInterval(() => {
    if (connect() || ++attempts >= 120) window.clearInterval(timer);
  }, 250);
  connect();
})();

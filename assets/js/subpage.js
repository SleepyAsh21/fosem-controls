/** Lightweight page behavior for static solution pages. */
document.addEventListener('DOMContentLoaded', () => {
  const header = document.getElementById('site-header');
  let scrollFrame = 0;

  window.addEventListener('scroll', () => {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      header?.classList.toggle('scrolled', window.scrollY > 20);
      scrollFrame = 0;
    });
  }, { passive: true });

  const form = document.getElementById('contact-enquiry-form');
  form?.addEventListener('submit', async event => {
    event.preventDefault();
    const status = document.getElementById('contact-enquiry-status');
    const submitButton = form.querySelector('[type="submit"]');

    if (!form.checkValidity()) {
      form.reportValidity();
      if (status) status.textContent = 'Please complete all required fields correctly.';
      return;
    }

    if (status) status.textContent = 'Sending your enquiry…';
    submitButton?.setAttribute('aria-busy', 'true');
    if (submitButton) submitButton.disabled = true;

    try {
      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString()
      });
      if (!response.ok) throw new Error(`Form submission failed with ${response.status}`);
      form.reset();
      if (status) status.textContent = 'Thank you. Your enquiry has been sent successfully.';
    } catch {
      if (status) status.textContent = 'We could not send your enquiry. Please email sales@fosemcontrols.com instead.';
    } finally {
      if (submitButton) submitButton.disabled = false;
      submitButton?.removeAttribute('aria-busy');
    }
  });
});

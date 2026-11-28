/**
 * Hydrates all contact & social links (Finale card + Quick CV modal)
 * from `src/config/socialLinks.js` and handles clipboard copy toasts.
 */
import { SOCIAL_LINKS } from '../config/socialLinks.js';
import { SFX } from '../audio/soundEngine.js';

let toastTimer = null;

export function copyTextWithToast(value, toastMessage, fallbackHref) {
  const copyToast = document.getElementById('copy-toast');
  const ta = document.createElement('textarea');
  ta.value = value;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    SFX.copyOk();
    if (copyToast) {
      copyToast.textContent = toastMessage;
      copyToast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => copyToast.classList.remove('show'), 2000);
    }
  } catch (err) {
    if (fallbackHref) window.location.href = fallbackHref;
  }
  document.body.removeChild(ta);
}

export function copyEmail() {
  copyTextWithToast(SOCIAL_LINKS.email, '✓ EMAIL COPIED!', SOCIAL_LINKS.emailHref);
}

export function copyPhone() {
  copyTextWithToast(SOCIAL_LINKS.phoneDisplay, '✓ PHONE COPIED!', SOCIAL_LINKS.phoneHref);
}

export function hydrateSocialLinks() {
  const setLink = (id, href, text) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (href) el.href = href;
    if (text) el.textContent = text;
  };

  const emailLabel = document.getElementById('copy-email-label');
  if (emailLabel) emailLabel.textContent = `EMAIL: ${SOCIAL_LINKS.email}`;

  setLink('finale-phone-link', SOCIAL_LINKS.phoneHref, `CALL: ${SOCIAL_LINKS.phoneDisplay}`);
  setLink('finale-linkedin-link', SOCIAL_LINKS.linkedin.href, 'LINKEDIN ↗');
  setLink('finale-credly-link', SOCIAL_LINKS.credly.href, 'CREDLY ↗');

  setLink('cv-email-link', SOCIAL_LINKS.emailHref, SOCIAL_LINKS.email);
  setLink('cv-phone-link', SOCIAL_LINKS.phoneHref, SOCIAL_LINKS.phoneDisplay);
  setLink('cv-linkedin-link', SOCIAL_LINKS.linkedin.href, 'LinkedIn ↗');
  setLink('cv-credly-link', SOCIAL_LINKS.credly.href, 'Credly ↗');
}

import { parseHTML } from 'linkedom';

const emailUtils = {

	getDomain(email) {
		if (typeof email !== 'string') return '';
		const parts = email.split('@');
		return parts.length === 2 ? parts[1] : '';
	},

		getDomainList(env) {
		let list = env?.domain;
		if (typeof list === 'string') {
			try { list = JSON.parse(list); } catch { list = [list]; }
		}
		if (!Array.isArray(list)) return [];
		return list.map(item => String(item).toLowerCase());
	},

	// [patch: subdomain-register] Domain check for registration / add-account / add-user.
	// Exact match against the configured domain list always passes (original behavior).
	// Only when the Worker variable subdomain_register is exactly 'true' does an address
	// under any subdomain of a listed domain also pass. Variable unset or any other
	// value = behavior identical to upstream.
	isAllowedDomain(env, email) {
		const domain = this.getDomain(email).toLowerCase();
		if (!domain) return false;
		const list = this.getDomainList(env);
		if (list.includes(domain)) return true;
		if (env?.subdomain_register !== 'true') return false;
		return list.some(item => domain.endsWith('.' + item));
	},

	// [patch: subdomain-register] Role avail_domain matching. Exact match always passes
	// (original behavior); allowSub=true (driven by the subdomain_register variable)
	// also matches any subdomain of a listed domain.
	matchDomainPerm(domain, availDomainItem, allowSub = false) {
		domain = String(domain || '').toLowerCase();
		availDomainItem = String(availDomainItem || '').toLowerCase();
		if (domain === availDomainItem) return true;
		if (!allowSub) return false;
		return domain.endsWith('.' + availDomainItem);
	},

	getName(email) {
		if (typeof email !== 'string') return '';
		const parts = email.trim().split('@');
		return parts.length === 2 ? parts[0] : '';
	},

	getBaseEmail(email) {
		const parts = email.split('@');
		if (parts.length !== 2) return '';
		const localPart = parts[0].split('+')[0];
		return localPart + '@' + parts[1];
	},

	formatText(text) {
		if (!text) return ''
		return text
			.split('\n')
			.map(line => {
				return line.replace(/[\u200B-\u200F\uFEFF\u034F\u200B-\u200F\u00A0\u3000\u00AD]/g, '')
					.replace(/\s+/g, ' ')
					.trim();
			})
			.join('\n')
			.replace(/\n{3,}/g, '\n')
			.trim();
	},

	htmlToText(content) {
		if (!content) return ''
		try {
			const wrappedContent = content.includes('<body')
				? content
				: `<!DOCTYPE html><html><body>${content}</body></html>`;
			const { document } = parseHTML(wrappedContent);
			document.querySelectorAll('style, script, title').forEach(el => el.remove());
			let text = document.body.innerText;
			return this.formatText(text);
		} catch (e) {
			console.error(e)
			return ''
		}
	},

	// 邮件列表只需纯文本摘要，避免为整封正文构造 DOM。
	htmlToListText(content) {
		if (!content) return '';
		const text = String(content)
			.replace(/<!--[\s\S]*?-->/g, ' ')
			.replace(/<(script|style|title|head)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
			.replace(/<\/?(?:br|p|div|li|tr|td|th|h[1-6]|blockquote|section|article|table|ul|ol)\b[^>]*>/gi, ' ')
			.replace(/<[^>]*>/g, ' ')
			.replace(/&(#(?:x[\da-f]+|\d+)|amp|lt|gt|quot|apos|nbsp|ndash|mdash|hellip|copy|reg|trade);/gi, (entity, name) => {
				const named = {
					amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
					ndash: '–', mdash: '—', hellip: '…', copy: '©', reg: '®', trade: '™'
				};
				if (name[0] !== '#') return named[name.toLowerCase()] || entity;
				const codePoint = name[1]?.toLowerCase() === 'x'
					? Number.parseInt(name.slice(2), 16)
					: Number.parseInt(name.slice(1), 10);
				try {
					return Number.isFinite(codePoint) ? String.fromCodePoint(codePoint) : entity;
				} catch {
					return entity;
				}
			});
		return this.formatText(text);
	}
};

export default emailUtils;

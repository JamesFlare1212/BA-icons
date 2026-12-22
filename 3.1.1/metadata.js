import { iconMetadata } from './catalog/descriptions.js';
export { iconMetadata };
const factions = {
    us: ['美国', '美军', '美方', '美军及盟友', 'USA', 'United States', 'US & allies'],
    ru: ['俄罗斯', '俄军', '俄方', 'Russia'],
    shared: ['共用', '双方', '双方共用', 'shared'],
    neutral: ['通用', '未分类', 'neutral'],
};
const categories = {
    units: '单位', weapons: '武器', ammo: '弹药', attributes: '属性',
    controls: '控件', flags: '旗帜',
};
const similar = { 'а': 'a', 'с': 'c', 'т': 't', 'м': 'm' };
function normalize(value) {
    return value.normalize('NFKD').toLowerCase()
        .replaceAll('×', 'x')
        .replace(/[астм]/g, ch => similar[ch])
        .replace(/[^\p{L}\p{N}]/gu, '');
}
function buildIndex() {
    return Object.values(iconMetadata).map(row => {
        const primary = [row.name, row.label, row.labelZh].map(normalize);
        if (!row.copyOf)
            primary.push(normalize(row.key));
        const keywords = [
            row.family || '', ...row.aliases, ...row.tags, row.category, categories[row.category],
            ...factions[row.faction],
        ].map(normalize);
        return { row, primary, keywords, role: [normalize(row.roleLabel), normalize(row.roleZh)] };
    });
}
let index;
export function searchIcons(query = '', filters = {}) {
    const text = normalize(query);
    const words = query.split(/\s+/).map(normalize).filter(Boolean);
    const hits = [];
    for (const { row, primary, keywords, role } of (index ??= buildIndex())) {
        if ((filters.category && row.category !== filters.category) ||
            (filters.role && row.role !== filters.role) ||
            (filters.family && row.family !== filters.family) ||
            (filters.faction && row.faction !== filters.faction) ||
            (filters.since && row.since !== filters.since))
            continue;
        let score = 0;
        if (text) {
            if (row.name === query || row.key === query)
                score = 0;
            else if (primary.includes(text) || role.includes(text))
                score = 1;
            else if (primary.some(s => s.startsWith(text)))
                score = 2;
            else if (keywords.includes(text))
                score = 3;
            else if (primary.some(s => s.includes(text)))
                score = 4;
            else if (keywords.some(s => s.includes(text)))
                score = 5;
            else if (words.length > 1 && words.every(w => primary.some(s => s.includes(w)) || keywords.some(s => s.includes(w)))) {
                score = words.some(w => role.includes(w)) ? 6 : 7;
            }
            else
                continue;
        }
        hits.push({ row, score });
    }
    return hits.sort((a, b) => a.score - b.score).map(hit => hit.row);
}

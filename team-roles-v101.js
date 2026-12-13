// Correct only known legacy labels. Keep new assignments and historical results intact.
const corner = new Set(['greig-sloan','bry-kelly','billy-burton','kelly-mcsporran']);
export function currentRole(slug, saved, fallback=''){
  const value = typeof saved==='string' && saved.trim() ? saved.trim() : fallback;
  if(corner.has(slug) && /^(?:(?:corner team|boxer|fighter|official fighter|team member)\s*(?:[•·&/|,+-]\s*|$))+$/i.test(value))return 'Corner Team';
  if(slug==='richard-davies' && /^sponsor\s+corner team$/i.test(value))return 'Sponsor • Corner Team';
  if(slug==='mr-wolfie' && /^Co-Founder & Joint Owner\s+Manager to Team Wolfie$/i.test(value))return 'Co-Founder & Joint Owner • Manager to Team Wolfie';
  return value;
}

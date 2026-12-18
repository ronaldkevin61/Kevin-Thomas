import { AppSettings, Member } from '../types';

export const DEFAULT_CHURCH_TITLES: string[] = [
  'Senior Pastor',
  'Associate Pastor',
  'Youth Pastor',
  'Worship Pastor',
  'Sunday School Superintendent',
  'Sunday School Teacher',
  'Choir Leader',
  'Worship Leader',
  'Church Secretary',
  'Church Treasurer',
  'Elder',
  'Deacon',
  'Ministry Coordinator',
  'Prayer Coordinator',
  'Small Group Leader',
  'Media Team Leader',
  'Usher Team Leader',
];

const normalizeName = (value?: string): string =>
  (value || '').trim().toLowerCase().replace(/\s+/g, ' ');

/**
 * Resolves a member's church titles by combining:
 * 1. Manual primary title (`member.churchTitle`) & manual tags (`member.churchTitles`)
 * 2. Auto-synced Sunday School Lead Teacher / Mentor roles
 * 3. Auto-synced Team Leader / Head roles (leaders only, never regular team members)
 * 4. Auto-synced Group Leader roles (leaders only)
 */
export function getMemberResolvedTitles(
  member: Member,
  settings?: AppSettings
): {
  primaryTitle: string;
  allTitles: string[];
  autoTitles: string[];
  manualTitles: string[];
} {
  const manualSet: string[] = [];
  const pushUnique = (list: string[], raw?: string) => {
    const clean = (raw || '').trim();
    if (!clean) return;
    if (!list.some(t => t.toLowerCase() === clean.toLowerCase())) {
      list.push(clean);
    }
  };

  pushUnique(manualSet, member.churchTitle);
  (member.churchTitles || []).forEach(t => pushUnique(manualSet, t));
  if (member.role && member.role.trim() && !['member', 'regular', 'visitor', 'guest'].includes(member.role.trim().toLowerCase())) {
    pushUnique(manualSet, member.role);
  }

  const autoSet: string[] = [];
  const memberNameNorm = normalizeName(member.name);

  if (settings) {
    // 1. Sunday School Teachers & Mentors
    (settings.sundaySchoolClasses || []).forEach(cls => {
      if (cls.isArchived) return;
      const isLead =
        (cls.leadTeacherId && cls.leadTeacherId === member.id) ||
        (cls.leadTeacherName && normalizeName(cls.leadTeacherName) === memberNameNorm);
      const isMentor =
        (cls.mentorIds || []).includes(member.id) ||
        (cls.mentorNames || []).some(n => normalizeName(n) === memberNameNorm);

      if (isLead) {
        pushUnique(
          autoSet,
          cls.name ? `Sunday School Teacher (${cls.name})` : 'Sunday School Teacher'
        );
      } else if (isMentor) {
        pushUnique(
          autoSet,
          cls.name ? `Sunday School Mentor (${cls.name})` : 'Sunday School Mentor'
        );
      }
    });

    // 2. Team Leaders / Heads ONLY (never regular team members)
    (settings.customTeams || []).forEach(team => {
      if (team.isArchived) return;
      const memberTeamRole = team.memberRoles?.[member.id] || '';
      const isLeader =
        (team.leaderId && team.leaderId === member.id) ||
        (team.leaderName && normalizeName(team.leaderName) === memberNameNorm) ||
        /lead|head|director|pastor|coordinator|chair|captain/i.test(memberTeamRole);
      if (isLeader) {
        pushUnique(autoSet, `${team.name} Leader`);
      }
    });

    // 3. Group Leaders ONLY (never regular group members)
    (settings.customGroups || []).forEach(grp => {
      if (grp.isArchived) return;
      const isLeader =
        (grp.leaderId && grp.leaderId === member.id) ||
        (grp.leaderName && normalizeName(grp.leaderName) === memberNameNorm);
      if (isLeader) {
        pushUnique(autoSet, `${grp.name} Leader`);
      }
    });
  }

  const allTitles: string[] = [];
  manualSet.forEach(t => pushUnique(allTitles, t));
  autoSet.forEach(t => pushUnique(allTitles, t));

  const primaryTitle =
    (member.churchTitle || '').trim() || allTitles[0] || '';

  return {
    primaryTitle,
    allTitles,
    autoTitles: autoSet,
    manualTitles: manualSet,
  };
}

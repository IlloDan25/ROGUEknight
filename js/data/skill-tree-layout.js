const BRANCH_WIDTH = 270;
const CATEGORY_SIZE = 124;
const SKILL_SIZE = 108;
const ROOT_SIZE = 116;
const CATEGORY_Y = 210;
const SKILL_Y = 350;
const SKILL_ROW_HEIGHT = 128;
const SKILLS_PER_ROW = 2;

export function getSkillTreeLayout(childCounts) {
  if (!Array.isArray(childCounts) || childCounts.some(count => !Number.isInteger(count) || count < 0)) {
    throw new Error('La cantidad de habilidades por rama no es válida.');
  }

  const branchCount = Math.max(1, childCounts.length);
  const width = Math.max(680, branchCount * BRANCH_WIDTH + 40);
  const firstBranchX = (width - branchCount * BRANCH_WIDTH) / 2;
  const maxRows = Math.max(1, ...childCounts.map(count => Math.ceil(count / SKILLS_PER_ROW)));
  const height = Math.max(
    500,
    SKILL_Y + (maxRows - 1) * SKILL_ROW_HEIGHT + SKILL_SIZE / 2 + 28,
  );
  const branches = childCounts.map((count, branchIndex) => {
    const centerX = firstBranchX + branchIndex * BRANCH_WIDTH + BRANCH_WIDTH / 2;
    const firstSkillTop = SKILL_Y - SKILL_SIZE / 2;
    const categoryBottom = CATEGORY_Y + CATEGORY_SIZE / 2;
    return {
      category: { x: centerX, y: CATEGORY_Y, width: CATEGORY_SIZE, height: CATEGORY_SIZE },
      junction: count > 1
        ? { x: centerX, y: (categoryBottom + firstSkillTop) / 2 }
        : null,
      skills: Array.from({ length: count }, (_, skillIndex) => ({
        x: centerX + (skillIndex % SKILLS_PER_ROW === 0 ? -70 : 70),
        y: SKILL_Y + Math.floor(skillIndex / SKILLS_PER_ROW) * SKILL_ROW_HEIGHT,
        width: SKILL_SIZE,
        height: SKILL_SIZE,
      })),
    };
  });

  return {
    width,
    height,
    skillSize: SKILL_SIZE,
    root: { x: width / 2, y: 58, width: ROOT_SIZE, height: ROOT_SIZE },
    branches,
  };
}

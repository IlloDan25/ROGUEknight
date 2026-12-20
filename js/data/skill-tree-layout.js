const BRANCH_WIDTH = 250;
const CATEGORY_WIDTH = 220;
const CATEGORY_HEIGHT = 72;
const SKILL_WIDTH = 106;
const SKILL_HEIGHT = 86;
const SKILL_ROW_HEIGHT = 100;
const SKILLS_PER_ROW = 2;

export function getSkillTreeLayout(childCounts) {
  if (!Array.isArray(childCounts) || childCounts.some(count => !Number.isInteger(count) || count < 0)) {
    throw new Error('La cantidad de habilidades por rama no es válida.');
  }

  const branchCount = Math.max(1, childCounts.length);
  const width = Math.max(680, branchCount * BRANCH_WIDTH + 40);
  const maxRows = Math.max(1, ...childCounts.map(count => Math.ceil(count / SKILLS_PER_ROW)));
  const height = 300 + maxRows * SKILL_ROW_HEIGHT;
  const branches = childCounts.map((count, branchIndex) => {
    const centerX = 20 + branchIndex * BRANCH_WIDTH + BRANCH_WIDTH / 2;
    return {
      category: { x: centerX, y: 155, width: CATEGORY_WIDTH, height: CATEGORY_HEIGHT },
      skills: Array.from({ length: count }, (_, skillIndex) => ({
        x: centerX + (skillIndex % SKILLS_PER_ROW === 0 ? -57 : 57),
        y: 265 + Math.floor(skillIndex / SKILLS_PER_ROW) * SKILL_ROW_HEIGHT,
        width: SKILL_WIDTH,
        height: SKILL_HEIGHT,
      })),
    };
  });

  return {
    width,
    height,
    root: { x: width / 2, y: 45 },
    branches,
  };
}

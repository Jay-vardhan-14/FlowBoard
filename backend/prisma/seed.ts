import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('🌱 Seeding database...');

  // Clean existing data
  await prisma.taskLabel.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.task.deleteMany();
  await prisma.label.deleteMany();
  await prisma.column.deleteMany();
  await prisma.board.deleteMany();
  await prisma.workspaceMember.deleteMany();
  await prisma.workspace.deleteMany();
  await prisma.user.deleteMany();

  // 2 demo users
  const passwordHash = await bcrypt.hash('password123', 12);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@flowboard.io',
      passwordHash,
      fullName: 'Alice Admin',
      authProvider: 'local',
    },
  });

  const member = await prisma.user.create({
    data: {
      email: 'member@flowboard.io',
      passwordHash,
      fullName: 'Bob Member',
      authProvider: 'local',
    },
  });

  console.log(`  ✓ Created users: ${admin.email}, ${member.email}`);

  // 1 workspace
  const workspace = await prisma.workspace.create({
    data: {
      name: 'Engineering',
      description: 'Engineering team workspace',
      slug: 'engineering',
      ownerId: admin.id,
      members: {
        create: [
          { userId: admin.id, role: 'owner' },
          { userId: member.id, role: 'member' },
        ],
      },
    },
  });

  console.log(`  ✓ Created workspace: ${workspace.name}`);

  // 3 labels
  const labelBug = await prisma.label.create({
    data: { workspaceId: workspace.id, name: 'Bug', color: '#EF4444' },
  });
  const labelFeature = await prisma.label.create({
    data: { workspaceId: workspace.id, name: 'Feature', color: '#3B82F6' },
  });
  const labelImprovement = await prisma.label.create({
    data: { workspaceId: workspace.id, name: 'Improvement', color: '#22C55E' },
  });

  console.log('  ✓ Created labels: Bug, Feature, Improvement');

  // Helper to create a board with default columns
  async function createBoardWithColumns(
    name: string,
    position: number
  ): Promise<{
    boardId: string;
    columns: { todo: string; inProgress: string; review: string; done: string };
  }> {
    const board = await prisma.board.create({
      data: {
        workspaceId: workspace.id,
        name,
        position,
        createdById: admin.id,
      },
    });

    const todo = await prisma.column.create({
      data: { boardId: board.id, name: 'To Do', position: 0 },
    });
    const inProgress = await prisma.column.create({
      data: { boardId: board.id, name: 'In Progress', position: 1 },
    });
    const review = await prisma.column.create({
      data: { boardId: board.id, name: 'Review', position: 2 },
    });
    const done = await prisma.column.create({
      data: { boardId: board.id, name: 'Done', position: 3 },
    });

    return {
      boardId: board.id,
      columns: {
        todo: todo.id,
        inProgress: inProgress.id,
        review: review.id,
        done: done.id,
      },
    };
  }

  // Board 1: Sprint 24
  const sprint = await createBoardWithColumns('Sprint 24', 0);
  console.log('  ✓ Created board: Sprint 24');

  // Board 2: Product Roadmap
  const roadmap = await createBoardWithColumns('Product Roadmap', 1);
  console.log('  ✓ Created board: Product Roadmap');

  // Sample tasks for Sprint 24
  const sprintTasks = [
    {
      title: 'Set up authentication flow',
      description: 'Implement JWT-based auth with login and registration endpoints.',
      priority: 'high',
      columnId: sprint.columns.done,
      assigneeId: admin.id,
      position: 0,
      completedAt: new Date(),
      labels: [labelFeature.id],
    },
    {
      title: 'Fix sidebar collapse on mobile',
      description: 'Sidebar does not collapse properly on screens below 768px.',
      priority: 'medium',
      columnId: sprint.columns.inProgress,
      assigneeId: member.id,
      position: 0,
      labels: [labelBug.id],
    },
    {
      title: 'Add drag-and-drop to Kanban board',
      description: 'Integrate @dnd-kit for task reordering between columns.',
      priority: 'high',
      columnId: sprint.columns.inProgress,
      assigneeId: admin.id,
      position: 1000,
      labels: [labelFeature.id],
    },
    {
      title: 'Write API documentation',
      description: 'Document all REST endpoints and WebSocket events.',
      priority: 'low',
      columnId: sprint.columns.todo,
      assigneeId: member.id,
      position: 0,
      labels: [labelImprovement.id],
    },
    {
      title: 'Implement task filtering',
      description: 'Filter tasks by assignee, priority, label, and due date.',
      priority: 'medium',
      columnId: sprint.columns.todo,
      assigneeId: admin.id,
      position: 1000,
      labels: [labelFeature.id],
    },
    {
      title: 'Optimize database queries',
      description: 'Add missing indexes and optimize N+1 queries in board loading.',
      priority: 'urgent',
      columnId: sprint.columns.review,
      assigneeId: admin.id,
      position: 0,
      labels: [labelImprovement.id],
    },
  ];

  for (const taskData of sprintTasks) {
    const { labels: labelIds, ...data } = taskData;
    await prisma.task.create({
      data: {
        boardId: sprint.boardId,
        createdById: admin.id,
        ...data,
        labels: {
          create: labelIds.map((labelId) => ({ labelId })),
        },
      },
    });
  }

  console.log(`  ✓ Created ${sprintTasks.length} tasks for Sprint 24`);

  // Sample tasks for Product Roadmap
  const roadmapTasks = [
    {
      title: 'User onboarding flow',
      description: 'Design and implement guided onboarding for new users.',
      priority: 'high',
      columnId: roadmap.columns.todo,
      assigneeId: admin.id,
      position: 0,
      labels: [labelFeature.id],
    },
    {
      title: 'Dark mode support',
      description: 'Implement dark mode toggle with proper color system.',
      priority: 'medium',
      columnId: roadmap.columns.todo,
      assigneeId: member.id,
      position: 1000,
      labels: [labelFeature.id],
    },
    {
      title: 'Analytics dashboard',
      description: 'Build workspace-level analytics with completion trends and assignee breakdown.',
      priority: 'high',
      columnId: roadmap.columns.inProgress,
      assigneeId: admin.id,
      position: 0,
      labels: [labelFeature.id],
    },
    {
      title: 'Keyboard shortcuts',
      description: 'Add Cmd+K command palette, N for new task, E for edit.',
      priority: 'low',
      columnId: roadmap.columns.todo,
      assigneeId: member.id,
      position: 2000,
      labels: [labelImprovement.id],
    },
  ];

  for (const taskData of roadmapTasks) {
    const { labels: labelIds, ...data } = taskData;
    await prisma.task.create({
      data: {
        boardId: roadmap.boardId,
        createdById: admin.id,
        ...data,
        labels: {
          create: labelIds.map((labelId) => ({ labelId })),
        },
      },
    });
  }

  console.log(`  ✓ Created ${roadmapTasks.length} tasks for Product Roadmap`);

  // Sample comments
  const firstTask = await prisma.task.findFirst({
    where: { boardId: sprint.boardId },
    orderBy: { createdAt: 'asc' },
  });

  if (firstTask) {
    await prisma.comment.create({
      data: {
        taskId: firstTask.id,
        userId: member.id,
        content: 'Looks good! Just needs a final review on the token refresh logic.',
      },
    });
    await prisma.comment.create({
      data: {
        taskId: firstTask.id,
        userId: admin.id,
        content: 'Updated the refresh token rotation — ready to merge.',
      },
    });
    console.log('  ✓ Created sample comments');
  }

  console.log('\n✅ Seed complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

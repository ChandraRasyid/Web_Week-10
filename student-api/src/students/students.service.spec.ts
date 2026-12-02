import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { StudentsService } from './students.service.js';

const prismaMock = {
  student: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
    groupBy: vi.fn(),
  },
};

describe('StudentsService', () => {
  let service: StudentsService;

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [StudentsService, { provide: PrismaService, useValue: prismaMock }],
    }).compile();

    service = module.get<StudentsService>(StudentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should throw NotFoundException when the student does not exist', async () => {
    prismaMock.student.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing-id')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('should return student statistics per major', async () => {
    prismaMock.student.count.mockResolvedValue(3);
    prismaMock.student.groupBy.mockResolvedValue([
      { major: 'Informatika', _count: { _all: 2 } },
      { major: 'Sistem Informasi', _count: { _all: 1 } },
    ]);

    await expect(service.stats()).resolves.toEqual({
      total: 3,
      perMajor: [
        { major: 'Informatika', count: 2 },
        { major: 'Sistem Informasi', count: 1 },
      ],
    });
  });
});

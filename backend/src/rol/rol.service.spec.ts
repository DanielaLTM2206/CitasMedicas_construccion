import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';
import { Rol } from './entities/rol.entity';
import { RolService } from './rol.service';

describe('RolService', () => {
  let service: RolService;

  const mockRolRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    remove: jest.fn(),
  };

  const rolBase: Rol = {
    id_rol: 'bb2b8198-4199-44ba-992d-6996b5bb42a3',
    nombre: 'ADMINISTRADOR',
    descripcion: 'Rol de administración del sistema',
    estado: true,
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolService,
        {
          provide: getRepositoryToken(Rol),
          useValue: mockRolRepository,
        },
      ],
    }).compile();

    service = module.get<RolService>(RolService);
  });

  it('R01 - create: debe crear y guardar un nuevo rol', async () => {
    const dto: CreateRolDto = {
      nombre: 'ADMINISTRADOR',
      descripcion: 'Rol de administración del sistema',
    };
    mockRolRepository.create.mockReturnValue(rolBase);
    mockRolRepository.save.mockResolvedValue(rolBase);

    const resultado = await service.create(dto);

    expect(mockRolRepository.create).toHaveBeenCalledWith(dto);
    expect(mockRolRepository.save).toHaveBeenCalledWith(rolBase);
    expect(resultado).toEqual(rolBase);
  });

  it('R02 - create: debe lanzar ConflictException cuando el nombre ya existe (23505)', async () => {
    const dto: CreateRolDto = { nombre: 'ADMINISTRADOR' };
    const errorPg = new QueryFailedError('INSERT', [], {
      code: '23505',
    } as unknown as Error);
    mockRolRepository.create.mockReturnValue(rolBase);
    mockRolRepository.save.mockRejectedValue(errorPg);

    await expect(service.create(dto)).rejects.toThrow(ConflictException);
  });

  it('R03 - findAll: debe devolver el listado de roles', async () => {
    mockRolRepository.find.mockResolvedValue([rolBase]);
    const resultado = await service.findAll();
    expect(resultado).toEqual([rolBase]);
  });

  it('R04 - findOne: debe devolver el rol cuando existe', async () => {
    mockRolRepository.findOneBy.mockResolvedValue(rolBase);
    const resultado = await service.findOne(rolBase.id_rol);
    expect(resultado).toEqual(rolBase);
  });

  it('R05 - findOne: debe lanzar NotFoundException cuando no existe', async () => {
    mockRolRepository.findOneBy.mockResolvedValue(null);
    await expect(service.findOne('inexistente')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('R06 - update: debe actualizar y guardar el rol', async () => {
    const dto: UpdateRolDto = { descripcion: 'Descripción actualizada' };
    const actualizado = { ...rolBase, ...dto };
    mockRolRepository.findOneBy.mockResolvedValue({ ...rolBase });
    mockRolRepository.save.mockResolvedValue(actualizado);

    const resultado = await service.update(rolBase.id_rol, dto);
    expect(resultado.descripcion).toBe('Descripción actualizada');
  });

  it('R07 - remove: debe eliminar un rol existente', async () => {
    mockRolRepository.findOneBy.mockResolvedValue(rolBase);
    mockRolRepository.remove.mockResolvedValue(rolBase);

    const resultado = await service.remove(rolBase.id_rol);
    expect(resultado.id_rol).toBe(rolBase.id_rol);
  });
});

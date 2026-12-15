import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { UpdatePersonaDto } from './dto/update-persona.dto';
import { Persona } from './entities/persona.entity';
import { PersonaService } from './persona.service';

describe('PersonaService', () => {
  let service: PersonaService;

  const mockPersonaRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    remove: jest.fn(),
  };

  const personaBase: Persona = {
    id_persona: 'aafb8198-4199-44ba-992d-6996b5bb42a3',
    nombres: 'Ana',
    apellidos: 'Perez',
    identificacion: '1720856433',
    correo: 'ana.prueba@example.com',
    telefono: '0991234567',
    estado: true,
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PersonaService,
        {
          provide: getRepositoryToken(Persona),
          useValue: mockPersonaRepository,
        },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  it('C01 - create: debe crear y guardar una nueva persona correctamente', async () => {
    // Arrange
    const dto: CreatePersonaDto = {
      nombres: 'Ana',
      apellidos: 'Perez',
      identificacion: '1720856433',
      correo: 'ana.prueba@example.com',
      telefono: '0991234567',
    };
    mockPersonaRepository.create.mockReturnValue(personaBase);
    mockPersonaRepository.save.mockResolvedValue(personaBase);

    // Act
    const resultado = await service.create(dto);

    // Assert
    //expect(mockPersonaRepository.create).toHaveBeenCalledTimes(1);
    expect(mockPersonaRepository.create).toHaveBeenCalledTimes(2);
    expect(mockPersonaRepository.create).toHaveBeenCalledWith(dto);
    expect(mockPersonaRepository.save).toHaveBeenCalledTimes(1);
    expect(mockPersonaRepository.save).toHaveBeenCalledWith(personaBase);
    expect(resultado).toEqual(personaBase);
  });

  it('C02 - create: debe lanzar ConflictException cuando la identificación ya existe (código PG 23505)', async () => {
    // Arrange
    const dto: CreatePersonaDto = {
      nombres: 'Ana',
      apellidos: 'Perez',
      identificacion: '1720856433',
      correo: 'ana.prueba@example.com',
    };
    const errorDuplicado = new QueryFailedError('INSERT INTO persona', [], {
      code: '23505',
    } as unknown as Error);
    mockPersonaRepository.create.mockReturnValue(personaBase);
    mockPersonaRepository.save.mockRejectedValue(errorDuplicado);

    // Act & Assert
    await expect(service.create(dto)).rejects.toThrow(ConflictException);
    expect(mockPersonaRepository.create).toHaveBeenCalledWith(dto);
    expect(mockPersonaRepository.save).toHaveBeenCalledTimes(1);
  });

  it('C03 - create: debe propagar un error inesperado de base de datos distinto de 23505', async () => {
    // Arrange
    const dto: CreatePersonaDto = {
      nombres: 'Carlos',
      apellidos: 'Lopez',
      identificacion: '1712345678',
      correo: 'carlos@example.com',
    };
    const errorInesperado = new Error('Error de conexión a PostgreSQL');
    mockPersonaRepository.create.mockReturnValue(personaBase);
    mockPersonaRepository.save.mockRejectedValue(errorInesperado);

    // Act & Assert
    await expect(service.create(dto)).rejects.toThrow(
      'Error de conexión a PostgreSQL',
    );
    expect(mockPersonaRepository.save).toHaveBeenCalledTimes(1);
  });

  it('C04 - findAll: debe retornar la lista de personas registradas', async () => {
    // Arrange
    const personas: Persona[] = [
      personaBase,
      {
        ...personaBase,
        id_persona: '22222222-2222-4222-8222-222222222222',
        nombres: 'Luis',
        identificacion: '1799999999',
      },
    ];
    mockPersonaRepository.find.mockResolvedValue(personas);

    // Act
    const resultado = await service.findAll();

    // Assert
    expect(mockPersonaRepository.find).toHaveBeenCalledTimes(1);
    expect(resultado).toHaveLength(2);
    expect(resultado).toEqual(personas);
  });

  it('C05 - findAll: debe retornar un arreglo vacío cuando no existen personas', async () => {
    // Arrange
    mockPersonaRepository.find.mockResolvedValue([]);

    // Act
    const resultado = await service.findAll();

    // Assert
    expect(mockPersonaRepository.find).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual([]);
  });

  it('C06 - findOne: debe retornar una persona existente consultada por su UUID', async () => {
    // Arrange
    const id = personaBase.id_persona;
    mockPersonaRepository.findOneBy.mockResolvedValue(personaBase);

    // Act
    const resultado = await service.findOne(id);

    // Assert
    expect(mockPersonaRepository.findOneBy).toHaveBeenCalledTimes(1);
    expect(mockPersonaRepository.findOneBy).toHaveBeenCalledWith({
      id_persona: id,
    });
    expect(resultado).toEqual(personaBase);
  });

  it('C07 - findOne: debe lanzar NotFoundException cuando no existe una persona con ese UUID', async () => {
    // Arrange
    const idInexistente = '00000000-0000-4000-8000-000000000000';
    mockPersonaRepository.findOneBy.mockResolvedValue(null);

    // Act & Assert
    await expect(service.findOne(idInexistente)).rejects.toThrow(
      NotFoundException,
    );
    expect(mockPersonaRepository.findOneBy).toHaveBeenCalledWith({
      id_persona: idInexistente,
    });
  });

  it('C08 - update: debe actualizar parcialmente una persona existente y guardar los cambios', async () => {
    // Arrange
    const id = personaBase.id_persona;
    const dto: UpdatePersonaDto = { telefono: '0989898980' };
    const personaExistente = { ...personaBase };
    const personaActualizada: Persona = {
      ...personaBase,
      telefono: '0989898980',
    };
    mockPersonaRepository.findOneBy.mockResolvedValue(personaExistente);
    mockPersonaRepository.save.mockResolvedValue(personaActualizada);

    // Act
    const resultado = await service.update(id, dto);

    // Assert
    expect(mockPersonaRepository.findOneBy).toHaveBeenCalledWith({
      id_persona: id,
    });
    expect(mockPersonaRepository.save).toHaveBeenCalledTimes(1);
    expect(mockPersonaRepository.save).toHaveBeenCalledWith(personaActualizada);
    expect(resultado.telefono).toBe('0989898980');
  });

  it('C09 - update: debe lanzar NotFoundException si el UUID no existe y no debe llamar a save', async () => {
    // Arrange
    const idInexistente = '00000000-0000-4000-8000-000000000000';
    const dto: UpdatePersonaDto = { telefono: '0989898980' };
    mockPersonaRepository.findOneBy.mockResolvedValue(null);

    // Act & Assert
    await expect(service.update(idInexistente, dto)).rejects.toThrow(
      NotFoundException,
    );
    expect(mockPersonaRepository.findOneBy).toHaveBeenCalledWith({
      id_persona: idInexistente,
    });
    expect(mockPersonaRepository.save).not.toHaveBeenCalled();
  });

  it('C10 - remove: debe eliminar una persona existente y retornar el mensaje de confirmación', async () => {
    // Arrange
    const id = personaBase.id_persona;
    mockPersonaRepository.findOneBy.mockResolvedValue(personaBase);
    mockPersonaRepository.remove.mockResolvedValue(personaBase);

    // Act
    const resultado = await service.remove(id);

    // Assert
    expect(mockPersonaRepository.findOneBy).toHaveBeenCalledWith({
      id_persona: id,
    });
    expect(mockPersonaRepository.remove).toHaveBeenCalledTimes(1);
    expect(mockPersonaRepository.remove).toHaveBeenCalledWith(personaBase);
    expect(resultado).toEqual({
      message: `Persona con id ${id} eliminada correctamente`,
      id_persona: id,
    });
  });
});

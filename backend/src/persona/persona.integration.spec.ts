import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Persona } from './entities/persona.entity';
import { PersonaService } from './persona.service';

describe('PersonaService (Integración con PostgreSQL)', () => {
    let module: TestingModule;
    let service: PersonaService;
    let repository: Repository<Persona>;

    beforeAll(async () => {
        const password = process.env.DB_TEST_PASSWORD;
        if (!password) {
            throw new Error(
                'Falta la variable de entorno DB_TEST_PASSWORD para las pruebas de integración',
            );
        }

        module = await Test.createTestingModule({
            imports: [
                TypeOrmModule.forRoot({
                    type: 'postgres',
                    host: '127.0.0.1',
                    port: 5435,
                    username: 'biblioteca_test',
                    password,
                    database: 'biblioteca_test_db',
                    entities: [Persona],
                    synchronize: true,
                    dropSchema: true,
                }),
                TypeOrmModule.forFeature([Persona]),
            ],
            providers: [PersonaService],
        }).compile();

        service = module.get<PersonaService>(PersonaService);
        repository = module.get<Repository<Persona>>(getRepositoryToken(Persona));
    });

    beforeEach(async () => {
        await repository.clear();
    });

    afterAll(async () => {
        if (module) {
            await module.close();
        }
    });

    it('I01 - debe crear y consultar una persona real en PostgreSQL', async () => {
        const creada = await service.create({
            nombres: 'Ana',
            apellidos: 'Perez',
            identificacion: '1720856433',
            correo: 'ana.integracion@example.com',
            telefono: '0991234567',
        });

        expect(creada.id_persona).toBeDefined();
        expect(creada.estado).toBe(true);

        const encontrada = await service.findOne(creada.id_persona);
        expect(encontrada.identificacion).toBe('1720856433');
        expect(encontrada.nombres).toBe('Ana');
    });

    it('I02 - debe lanzar ConflictException con identificación duplicada (error real 23505)', async () => {
        const dto = {
            nombres: 'Ana',
            apellidos: 'Perez',
            identificacion: '1720856433',
            correo: 'ana.dup@example.com',
        };

        await service.create(dto);
        await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });

    it('I03 - debe listar, actualizar y eliminar una persona en PostgreSQL', async () => {
        const creada = await service.create({
            nombres: 'Luis',
            apellidos: 'Gomez',
            identificacion: '1711111111',
            correo: 'luis@example.com',
            telefono: '0990000000',
        });

        const lista = await service.findAll();
        expect(lista).toHaveLength(1);

        const actualizada = await service.update(creada.id_persona, {
            telefono: '0989898980',
        });
        expect(actualizada.telefono).toBe('0989898980');

        const eliminada = await service.remove(creada.id_persona);
        expect(eliminada.id_persona).toBe(creada.id_persona);

        await expect(service.findOne(creada.id_persona)).rejects.toThrow(
            NotFoundException,
        );
    });
});
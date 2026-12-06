import { DataTypes, Op } from 'sequelize';
import sequelize from '../config/database.js';
import Cliente from './cliente.model.js';

const Agendamento = sequelize.define(
  'Agendamento',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    servico: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    profissional: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    dataHora: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('agendado', 'cancelado', 'concluido'),
      allowNull: false,
      defaultValue: 'agendado',
    },
    clienteId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    indexes: [
      {
        name: 'uniq_profissional_horario_ativo',
        unique: true,
        fields: ['profissional', 'dataHora'],
        where: {
          status: 'agendado',
          profissional: { [Op.ne]: 'Sem preferência' },
        },
      },
    ],
  }
);

Cliente.hasMany(Agendamento, { foreignKey: 'clienteId', as: 'agendamentos' });
Agendamento.belongsTo(Cliente, { foreignKey: 'clienteId', as: 'cliente' });

export default Agendamento;

import { DataTypes } from "sequelize";
import { sequelize } from "../db.js";

export const ORDER_STATUSES = ["pending", "shipped", "delivered", "cancelled"];

const statusColumn = {
  type: DataTypes.ENUM(...ORDER_STATUSES),
  allowNull: false,
  defaultValue: "pending",
};

export const Order = sequelize.define(
  "order",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    total: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    status: {
      ...statusColumn,
      validate: { isIn: [ORDER_STATUSES] },
    },
  },
  {
    timestamps: true,
  },
);

export const migrateOrderStatus = async () => {
  const queryInterface = sequelize.getQueryInterface();
  const columns = await queryInterface.describeTable(Order.getTableName());
  if (!columns.status) {
    await queryInterface.addColumn(Order.getTableName(), "status", statusColumn);
    console.log("Migración: columna 'status' agregada a la tabla de órdenes.");
  }
};

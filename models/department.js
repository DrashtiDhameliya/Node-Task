const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const Employee = require("../models/employee.js")
const Department = sequelize.define(
  "departments",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      allowNull: false,
      primaryKey: true,
    },
    name: DataTypes.STRING,
    status: {
      type: DataTypes.ENUM("active", "inactive"),
      defaultValue: "active",
    },
    deleted_at: DataTypes.DATE,
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    underscored: true,
    timestamps: true,
    paranoid: true,
  }
);
// Associations
// Department.hasMany(Employee, { foreignKey: "department_id" });
// Employee.belongsTo(Department, { foreignKey: "department_id" });
module.exports = Department;

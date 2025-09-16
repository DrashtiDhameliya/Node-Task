const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const Department = require("./department")

const Employee = sequelize.define(
  "employees",
  {
    id: {
      type: DataTypes.BIGINT,
      autoIncrement: true,
      allowNull: false,
      primaryKey: true,
    },
    department_id: {
      type: DataTypes.BIGINT,
      allowNull: false,
      references: {
        model: Department,
        key: "id",
      },
    },
    name: {
      type: DataTypes.STRING(191),
      allowNull: false,
    },
    dob: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    phone: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
    },
    phone_hash: {
  type: DataTypes.STRING,
  allowNull: false,
  unique: true,
},
    photo: {
      type: DataTypes.STRING(1024),
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING(320),
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
    },
    salary: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      validate: { min: 0 },
    },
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
Department.hasMany(Employee, { foreignKey: "department_id" });
Employee.belongsTo(Department, { foreignKey: "department_id" });

module.exports = Employee;

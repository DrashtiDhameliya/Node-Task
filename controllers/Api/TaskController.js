const crypto = require("crypto");
const { Op, Sequelize, QueryTypes } = require("sequelize");
const Employee = require("../../models/employee");
const Department = require("../../models/department");
const sequelize = require("../../config/db");

exports.indexdepartment = async (req,res,next) => {
    try {
      const body = req.body || {};
      let { page, limit, search = "" } = body;
      page = parseInt(page) || 1;
      limit = parseInt(limit) || 10;

      const query = { deleted_at: null };

      if (search) {
        query.name = { $regex: search, $options: "i" };
      }

      const count = await Department.countDocuments(query);

      const departments = await Department.find(query)
        .skip((page - 1) * limit)
        .limit(limit)
        .sort({ created_at: -1 });

      return res.status(200).json({
        success: true,
        data: {
          count,
          result: departments,
          page,
          limit,
          message: "success",
        },
      });
    } catch (error) {
      console.error("error:", error);
      return res
        .status(500)
        .json({ success: false, message: "Internal server error" });
    }
}

exports.viewdepartment = async (req,res,next) => {
     try {
      const department = await Department.findOne({
        _id: req.params.id,
        deleted_at: null,
      });

      if (!department) {
        return res
          .status(404)
          .json({ success: false, message: "Department not found" });
      }

      return res.status(200).json({
        success: true,
        data: { result: department, message: "success" },
      });
    } catch (error) {
      console.error("error:", error);
      return res
        .status(500)
        .json({ success: false, message: "Internal server error" });
    }
}

exports.createdepartment = async (req,res,next) => {
      try {
      const { name,status } = req.body;
      if (!name) {
        return res.status(400).json({
          success: false,
          message: "Department name is required",
        });
      }

      const existing = await Department.findOne({
        name,
        deleted_at: null,
      });

      if (existing) {
        return res
          .status(400)
          .json({ success: false, message: "Department already exists" });
      }

      const newDepartment = await Department.create({ name,status});

      return res.status(200).json({
        success: true,
        data: newDepartment,
        message: "Department created successfully",
      });
    } catch (error) {
      console.error("error:", error);
      return res
        .status(500)
        .json({ success: false, message: "Internal server error" });
    }
}

exports.updatedepartment = async (req, res, next) => {
  try {
    const { name, status } = req.body;
    if (!name) {
      return res
        .status(400)
        .json({ success: false, message: "Department name is required" });
    }

    const department = await Department.findByPk(req.params.id);
    if (!department) {
      return res
        .status(404)
        .json({ success: false, message: "Department not found" });
    }

    department.name = name;
    department.status = status;

    await department.save();

    return res.status(200).json({
      success: true,
      data: department,
      message: "Department updated successfully",
    });
  } catch (error) {
    console.error("error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
}

exports.deletedepartment = async (req,res,next) => {
    try {
    await Department.destroy({
      where: {
        id: req.params.id,
      },
    });
    return res
      .status(200)
      .json({
        success: true,
        data: { result: [], message: "Department deleted successfully" },
      });
  } catch (error) {
    return res
      .status(500)
      .json({
        success: false,
        error: { message: "Something went wrong.", error_message: error },
      });
  }
}



exports.index = async (req, res, next) => {
  try {
    let page = req.body.page ? parseInt(req.body.page) : 1;
    let limit = req.body.limit ? parseInt(req.body.limit) : 10;
    if (isNaN(page) || page < 1) page = 1;
    if (isNaN(limit) || limit < 1 || limit > 100) limit = 10;
    const offset = (page - 1) * limit;

    const where = {};
    if (req.body.status) where.status = req.body.status;
    if (req.body.department_id) where.department_id = req.body.department_id;

    if (req.body.search) {
      const s = req.body.search.trim();
      const phoneHashCond = /^\+?\d[\d\s\-()]{3,}$/.test(s)
        ? { phone_hash: sha256Hex(s.replace(/\s+/g, "")) }
        : {};
      Object.assign(where, {
        [Op.or]: [
          { name: { [Op.like]: `%${s}%` } },
          { email: { [Op.like]: `%${s}%` } },
          phoneHashCond,
        ],
      });
    }

    const result = await Employee.findAndCountAll({
      attributes: [
        "id",
        "department_id",
        "name",
        "dob",
        "email",
        "photo",
        "salary",
        "status",
        "created_at",
        "updated_at",
      ],
      include: [
        { model: Department, attributes: ["id", "name", "status"] },
      ],
      where,
      order: [["id", "DESC"]],
      limit,
      offset,
    });

    const rows = result.rows.map((e) => {
      let phone = null;
      try {
        if (e.phone_cipher && e.phone_iv && e.phone_tag) {
          phone = decryptPhone(e.phone_cipher, e.phone_iv, e.phone_tag);
        }
      } catch (_) {
      
      }
      const plain = e.toJSON();
      delete plain.phone_cipher;
      delete plain.phone_iv;
      delete plain.phone_tag;
      return { ...plain, phone };
    });

    return res.status(200).json({
      success: true,
      data: {
        result: { rows, count: result.count, page, limit },
        message: "success",
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: "Something went wrong.", error_message: error.message },
    });
  }
};


exports.view = async (req, res, next) => {
  try {
    const id = req.params.id;
    const e = await Employee.findOne({
      where: { id },
      include: [{ model: Department, attributes: ["id", "name", "status"] }],
    });
    if (!e) {
      return res.status(404).json({
        success: false,
        error: { message: "Employee not found." },
      });
    }
    let phone = null;
    try {
      if (e.phone_cipher && e.phone_iv && e.phone_tag) {
        phone = decryptPhone(e.phone_cipher, e.phone_iv, e.phone_tag);
      }
    } catch (_) {}
    const plain = e.toJSON();
    delete plain.phone_cipher;
    delete plain.phone_iv;
    delete plain.phone_tag;

    return res.status(200).json({
      success: true,
      data: { result: { ...plain, phone }, message: "success" },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: "Something went wrong.", error_message: error.message },
    });
  }
};


function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}



exports.create = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const { department_id, name, dob, phone, photo, email, salary, status } = req.body;

    const dept = await Department.findByPk(department_id, { transaction: t });
    if (!dept) {
      await t.rollback();
      return res.status(404).json({
        success: false,
        error: { message: "Department not found." },
      });
    }

    const phoneString = (phone !== undefined && phone !== null) ? String(phone).trim() : "";
    if (!phoneString) {
      await t.rollback();
      return res.status(400).json({
        success: false,
        error: { message: "Phone number is required." },
      });
    }

    const phone_hash = sha256Hex(phoneString.replace(/\s+/g, ""));

    const existing = await Employee.findOne({
      where: { [Op.or]: [{ email }, { phone_hash }] },
      transaction: t,
      paranoid: true,
    });

    if (existing) {
      await t.rollback();
      return res.status(409).json({
        success: false,
        error: { message: "Duplicate employee (email or phone already exists)." },
      });
    }

    const created = await Employee.create(
      {
        department_id,
        name: name.trim(),
        dob,
        phone: phoneString, 
        phone_hash,         
        photo: photo || null,
        email: email.trim().toLowerCase(),
        salary: Number(salary),
        status: status || "active",
      },
      { transaction: t }
    );

    await t.commit();
    return res.status(201).json({
      success: true,
      data: {
        result: { id: created.id },
        message: "Employee created successfully",
      },
    });
  } catch (error) {
    await t.rollback();
    console.error("error:", error);
    return res.status(500).json({
      success: false,
      error: {
        message: "Something went wrong.",
        error_message: error.message,
      },
    });
  }
};

exports.update = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const id = req.params.id;
    const employee = await Employee.findByPk(id, { transaction: t });

    if (!employee) {
      await t.rollback();
      return res.status(404).json({ success: false, error: { message: "Employee not found." } });
    }

    if (req.body.department_id !== undefined) {
      const dept = await Department.findByPk(req.body.department_id, { transaction: t });
      if (!dept) {
        await t.rollback();
        return res.status(404).json({ success: false, error: { message: "Department not found." } });
      }
      employee.department_id = req.body.department_id;
    }

    if (req.body.email !== undefined && req.body.email !== null) {
      const newEmail = String(req.body.email).trim().toLowerCase();
      const currentEmail = (employee.email || "").toLowerCase();
      if (newEmail && newEmail !== currentEmail) {
        const existsEmail = await Employee.findOne({
          where: { email: newEmail, id: { [Op.ne]: id } },
          transaction: t,
        });
        if (existsEmail) {
          await t.rollback();
          return res.status(409).json({
            success: false,
            error: { message: "Another employee with this email already exists." },
          });
        }
        employee.email = newEmail;
      }
    }

    if (req.body.phone !== undefined && req.body.phone !== null) {
      
      let phoneRaw = req.body.phone;
      let phoneString;

      if (typeof phoneRaw === "object") {
       
        if (phoneRaw.number) phoneString = String(phoneRaw.number).trim();
        else phoneString = JSON.stringify(phoneRaw).trim(); 
      } else {
        phoneString = String(phoneRaw).trim();
      }

      if (!phoneString) {
        await t.rollback();
        return res.status(400).json({ success: false, error: { message: "Phone is empty or invalid." } });
      }

      const newPlain = phoneString.replace(/\s+/g, "");
      const newHash = sha256Hex(newPlain);

      const existsPhone = await Employee.findOne({
        where: {
          [Op.or]: [{ phone: newHash }, { phone_hash: newHash }],
          id: { [Op.ne]: id },
        },
        transaction: t,
      });

      if (existsPhone) {
        await t.rollback();
        return res.status(409).json({
          success: false,
          error: { message: "Another employee with this phone already exists." },
        });
      }

  
      if ("phone_hash" in employee) employee.phone_hash = newHash;

      
    }

    if (req.body.name !== undefined && req.body.name !== null) employee.name = String(req.body.name).trim();
    if (req.body.dob !== undefined) employee.dob = req.body.dob;
    if (req.body.phone !== undefined) employee.phone = req.body.phone;
    if (req.body.photo !== undefined) employee.photo = req.body.photo || null;
    if (req.body.salary !== undefined) employee.salary = Number(req.body.salary);
    if (req.body.status !== undefined) employee.status = req.body.status;

    await employee.save({ transaction: t });
    await t.commit();

    return res.status(200).json({
      success: true,
      data: { result: employee.id, message: "Employee updated successfully" },
    });
  } catch (error) {
    await t.rollback();
    console.error("update employee error:", error);
    return res.status(500).json({
      success: false,
      error: { message: "Something went wrong.", error_message: error.message },
    });
  }
};


exports.delete = async (req, res, next) => {
  try {
    const id = req.params.id;
    const deleted = await Employee.destroy({ where: { id } });
    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: { message: "Employee not found." },
      });
    }
    return res.status(200).json({
      success: true,
      data: { result: [], message: "Employee deleted successfully" },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: "Something went wrong.", error_message: error.message },
    });
  }
};

exports.salary = async (req, res, next) => {
  try {
    
    const highestPerDept = await sequelize.query(
      `
      SELECT d.id AS department_id, d.name AS department_name, MAX(e.salary) AS max_salary
      FROM departments d
      LEFT JOIN employees e ON e.department_id = d.id AND e.deleted_at IS NULL
      WHERE d.deleted_at IS NULL
      GROUP BY d.id, d.name
      ORDER BY d.id ASC;
      `,
      { type: QueryTypes.SELECT }
    );

    const ranges = Array.isArray(req.body?.ranges) && req.body.ranges.length
      ? req.body.ranges
      : [
          { min: 0, max: 50000, label: "0-50000" },
          { min: 50001, max: 100000, label: "50001-100000" },
          { min: 100001, label: "100000+" },
        ];


    const caseSums = ranges.map((r, idx) => {
      const label = r.label
        || (r.max ? `${r.min}-${r.max}` : `${r.min}+`);
      if (r.max !== undefined) {
        return `SUM(CASE WHEN salary BETWEEN ${Number(r.min)} AND ${Number(r.max)} THEN 1 ELSE 0 END) AS \`${label}\``;
      } else {
        return `SUM(CASE WHEN salary >= ${Number(r.min)} THEN 1 ELSE 0 END) AS \`${label}\``;
      }
    }).join(",\n       ");

    const salaryRangeRow = await sequelize.query(
      `
      SELECT
        ${caseSums}
      FROM employees
      WHERE deleted_at IS NULL;
      `,
      { type: QueryTypes.SELECT }
    );
    const salaryRangeCounts = salaryRangeRow[0] || {};

    const youngestPerDept = await sequelize.query(
      `
      SELECT x.department_id,
             d.name AS department_name,
             x.id AS employee_id,
             x.name AS employee_name,
             TIMESTAMPDIFF(YEAR, x.dob, CURDATE()) AS age_years
      FROM (
        SELECT e.*,
               ROW_NUMBER() OVER (PARTITION BY e.department_id ORDER BY e.dob DESC) AS rn
        FROM employees e
        WHERE e.deleted_at IS NULL
      ) AS x
      INNER JOIN departments d ON d.id = x.department_id AND d.deleted_at IS NULL
      WHERE x.rn = 1
      ORDER BY x.department_id ASC;
      `,
      { type: QueryTypes.SELECT }
    );

    return res.status(200).json({
      success: true,
      data: {
        result: {
          highest_salary_by_department: highestPerDept,
          salary_range_counts: salaryRangeCounts, 
          youngest_employee_by_department: youngestPerDept,
        },
        message: "success",
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { message: "Something went wrong.", error_message: error.message },
    });
  }
};
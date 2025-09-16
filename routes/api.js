const path = require('path');
const express = require('express');
const TaskController = require("../controllers/Api/TaskController.js")
const router = express.Router();

router.post('/department',TaskController.indexdepartment);
router.get('/department/view/:id', TaskController.viewdepartment);
router.post('/department/create', TaskController.createdepartment);
router.post('/department/update/:id', TaskController.updatedepartment);
router.delete('/department/delete/:id',TaskController.deletedepartment);


router.post('/employees',TaskController.index);
router.get('/employees/view/:id', TaskController.view);
router.post('/employees/create', TaskController.create);
router.post('/employees/update/:id', TaskController.update);
router.delete('/employees/delete/:id',TaskController.delete);
router.post('/employees/salary',TaskController.salary);

module.exports = router;
const groupService = require('../services/groupService');

async function listGroups(_req, res) {
  const groups = await groupService.listGroups();
  res.json({ success: true, data: groups });
}

async function createGroup(req, res) {
  const group = await groupService.createGroup(req.body);
  res.status(201).json({ success: true, data: group });
}

async function getGroup(req, res) {
  const group = await groupService.getGroupById(req.params.groupId);
  res.json({ success: true, data: group });
}

async function addMember(req, res) {
  const group = await groupService.addMember(req.params.groupId, req.body.name);
  res.status(201).json({ success: true, data: group });
}

module.exports = {
  listGroups,
  createGroup,
  getGroup,
  addMember,
};

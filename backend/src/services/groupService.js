const Group = require('../models/Group');
const AppError = require('../utils/AppError');

async function listGroups() {
  return Group.find().sort({ createdAt: -1 }).lean();
}

async function createGroup({ name, currency, members }) {
  const group = await Group.create({
    name,
    currency,
    members: members.map((memberName) => ({ name: memberName })),
  });
  return group;
}

async function getGroupById(groupId) {
  const group = await Group.findById(groupId);
  if (!group) {
    throw new AppError('Room/group not found', 404);
  }
  return group;
}

async function addMember(groupId, name) {
  const group = await getGroupById(groupId);
  const exists = group.members.some(
    (m) => m.name.toLowerCase() === name.trim().toLowerCase()
  );

  if (exists) {
    throw new AppError(`Roommate "${name}" already exists in this room`, 409);
  }

  group.members.push({ name: name.trim() });
  await group.save();
  return group;
}

module.exports = {
  listGroups,
  createGroup,
  getGroupById,
  addMember,
};

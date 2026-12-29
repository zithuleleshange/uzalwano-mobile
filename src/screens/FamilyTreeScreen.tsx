import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import {
  Card,
  Title,
  FAB,
  ActivityIndicator,
  Text,
  Chip,
} from 'react-native-paper';
import Svg, { Line, Text as SvgText, Rect } from 'react-native-svg';
import { FamilyMember, FamilyRelationship } from '../models/types';
import { apiService } from '../services/ApiService';
import i18n from '../i18n/i18n';
import { showMessage } from '../utils/alerts';
import { shareText } from '../utils/sharing';

const { width: screenWidth } = Dimensions.get('window');

interface TreeNode {
  member: FamilyMember;
  x: number;
  y: number;
  children: TreeNode[];
  spouse?: FamilyMember;
}

const FamilyTreeScreen: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [relationships, setRelationships] = useState<FamilyRelationship[]>([]);
  const [treeData, setTreeData] = useState<TreeNode[]>([]);
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (members.length > 0) {
      buildFamilyTree();
    } else {
      setTreeData([]);
    }
  }, [members, relationships]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [membersResponse, relationshipsResponse] = await Promise.all([
        apiService.getFamilyMembers(),
        apiService.getFamilyRelationships(),
      ]);
      setMembers(membersResponse);
      setRelationships(relationshipsResponse);
    } catch (error) {
      console.error('Error loading family tree data:', error);
      showMessage(
        i18n.t('errors.error'),
        i18n.t('errors.networkError')
      );
    } finally {
      setLoading(false);
    }
  };

  const buildFamilyTree = () => {
    // Find root members (those without parents)
    const roots = findRootMembers();
    const rootMembers = roots.length > 0 ? roots : members.slice(0, 1);

    // Build tree structure
    const tree: TreeNode[] = rootMembers.map((member, index) => ({
      member,
      x: 100 + (index * 200),
      y: 50,
      children: [],
    }));

    // Add children and spouses
    tree.forEach(node => {
      addChildrenAndSpouse(node, 1, new Set<number>());
    });

    setTreeData(tree);
  };

  const findRootMembers = (): FamilyMember[] => {
    const childIds = new Set(
      relationships
        .filter(rel => rel.relationshipType === 'CHILD')
        .map(rel => rel.personId)
    );

    return members.filter(member => !childIds.has(member.id!));
  };

  const addChildrenAndSpouse = (
    node: TreeNode,
    level: number,
    ancestors: Set<number>
  ) => {
    const memberId = node.member.id!;
    if (ancestors.has(memberId)) return;
    const path = new Set(ancestors);
    path.add(memberId);

    // Find spouse
    const spouseRelationship = relationships.find(rel =>
      (rel.personId === memberId || rel.relatedPersonId === memberId) &&
      rel.relationshipType === 'SPOUSE'
    );

    if (spouseRelationship) {
      const spouseId = spouseRelationship.personId === memberId
        ? spouseRelationship.relatedPersonId
        : spouseRelationship.personId;
      const spouse = members.find(m => m.id === spouseId);
      if (spouse) {
        node.spouse = spouse;
      }
    }

    // Find children
    const childrenRelationships = relationships.filter(rel =>
      rel.relationshipType === 'CHILD' &&
      (rel.personId === memberId || rel.relatedPersonId === memberId)
    );

    const childrenIds = childrenRelationships.map(rel =>
      rel.personId === memberId ? rel.relatedPersonId : rel.personId
    );

    node.children = childrenIds.map((childId, index) => {
      const child = members.find(m => m.id === childId);
      if (!child) return null;

      const childNode: TreeNode = {
        member: child,
        x: node.x + (index - (childrenIds.length - 1) / 2) * 150,
        y: node.y + 120 * level,
        children: [],
      };

      addChildrenAndSpouse(childNode, level + 1, path);
      return childNode;
    }).filter(Boolean) as TreeNode[];
  };

  const renderTreeNode = (node: TreeNode, index: number) => {
    if (!node) return null;

    const nodeSize = 80;
    const spouseOffset = 120;

    return (
      <React.Fragment key={`node-${node.member.id}-${index}`}>
        {/* Main person */}
        <Rect
          x={node.x - nodeSize / 2}
          y={node.y - nodeSize / 2}
          width={nodeSize}
          height={nodeSize}
          fill={selectedMember?.id === node.member.id ? "#1976D2" : "#4CAF50"}
          stroke="#fff"
          strokeWidth={2}
          rx={8}
          onPress={() => setSelectedMember(node.member)}
        />
        <SvgText
          x={node.x}
          y={node.y - 10}
          textAnchor="middle"
          fontSize="12"
          fill="#fff"
          fontWeight="bold"
        >
          {node.member.firstName}
        </SvgText>
        <SvgText
          x={node.x}
          y={node.y + 5}
          textAnchor="middle"
          fontSize="10"
          fill="#fff"
        >
          {node.member.lastName}
        </SvgText>
        {node.member.dateOfBirth && (
          <SvgText
            x={node.x}
            y={node.y + 18}
            textAnchor="middle"
            fontSize="8"
            fill="#fff"
          >
            {new Date(node.member.dateOfBirth).getFullYear()}
          </SvgText>
        )}

        {/* Spouse */}
        {node.spouse && (
          <>
            <Rect
              x={node.x + spouseOffset - nodeSize / 2}
              y={node.y - nodeSize / 2}
              width={nodeSize}
              height={nodeSize}
              fill="#FF9800"
              stroke="#fff"
              strokeWidth={2}
              rx={8}
              onPress={() => setSelectedMember(node.spouse!)}
            />
            <SvgText
              x={node.x + spouseOffset}
              y={node.y - 10}
              textAnchor="middle"
              fontSize="12"
              fill="#fff"
              fontWeight="bold"
            >
              {node.spouse.firstName}
            </SvgText>
            <SvgText
              x={node.x + spouseOffset}
              y={node.y + 5}
              textAnchor="middle"
              fontSize="10"
              fill="#fff"
            >
              {node.spouse.lastName}
            </SvgText>

            {/* Marriage line */}
            <Line
              x1={node.x + nodeSize / 2}
              y1={node.y}
              x2={node.x + spouseOffset - nodeSize / 2}
              y2={node.y}
              stroke="#FF9800"
              strokeWidth={3}
            />
          </>
        )}

        {/* Children lines */}
        {node.children.map((child, childIndex) => (
          <Line
            key={`line-${node.member.id}-${child.member.id}`}
            x1={node.x}
            y1={node.y + nodeSize / 2}
            x2={child.x}
            y2={child.y - nodeSize / 2}
            stroke="#666"
            strokeWidth={2}
          />
        ))}

        {/* Render children recursively */}
        {node.children.map((child, childIndex) => renderTreeNode(child, childIndex))}
      </React.Fragment>
    );
  };

  const getTreeDimensions = () => {
    if (treeData.length === 0) return { width: screenWidth, height: 400, viewBoxX: 0 };

    let minX = Infinity, maxX = -Infinity, maxY = 0;

    const calculateBounds = (nodes: TreeNode[]) => {
      nodes.forEach(node => {
        minX = Math.min(minX, node.x - 40);
        maxX = Math.max(maxX, node.x + 40);
        if (node.spouse) {
          maxX = Math.max(maxX, node.x + 120 + 40);
        }
        maxY = Math.max(maxY, node.y + 40);
        if (node.children.length > 0) {
          calculateBounds(node.children);
        }
      });
    };

    calculateBounds(treeData);

    return {
      width: Math.max(screenWidth, maxX - minX + 80),
      height: Math.max(400, maxY + 100),
      viewBoxX: minX - 40,
    };
  };

  const shareTree = async () => {
    if (treeData.length === 0) {
      showMessage(i18n.t('errors.error'), 'There is no family tree data to share.');
      return;
    }

    const lines: string[] = ['Uzalwano family tree'];
    const appendNode = (node: TreeNode, depth: number, visited: Set<number>) => {
      const id = node.member.id!;
      if (visited.has(id)) return;
      visited.add(id);
      const indent = '  '.repeat(depth);
      lines.push(`${indent}${node.member.firstName} ${node.member.lastName}`);
      if (node.spouse) {
        lines.push(`${indent}  Spouse: ${node.spouse.firstName} ${node.spouse.lastName}`);
        if (node.spouse.id !== undefined) visited.add(node.spouse.id);
      }
      node.children.forEach(child => appendNode(child, depth + 1, visited));
    };
    treeData.forEach(node => appendNode(node, 0, new Set<number>()));

    try {
      await shareText('Uzalwano family tree', lines.join('\n'));
    } catch (error) {
      console.error('Error sharing family tree:', error);
      showMessage(i18n.t('errors.error'), i18n.t('errors.networkError'));
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>{i18n.t('common.loading')}</Text>
      </View>
    );
  }

  const { width: treeWidth, height: treeHeight, viewBoxX } = getTreeDimensions();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Title style={styles.title}>{i18n.t('familyTree.title')}</Title>
        <View style={styles.controls}>
          <Chip
            icon="magnify-plus"
            onPress={() => setZoom(current => Math.min(2.5, current * 1.2))}
            style={styles.controlChip}
          >
            {i18n.t('familyTree.zoomIn')}
          </Chip>
          <Chip
            icon="magnify-minus"
            onPress={() => setZoom(current => Math.max(0.5, current / 1.2))}
            style={styles.controlChip}
          >
            {i18n.t('familyTree.zoomOut')}
          </Chip>
          <Chip
            icon="refresh"
            onPress={() => {
              setZoom(1);
              void loadData();
            }}
            style={styles.controlChip}
          >
            {i18n.t('familyTree.reset')}
          </Chip>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContainer}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          <Svg
            width={treeWidth * zoom}
            height={treeHeight * zoom}
            viewBox={`${viewBoxX} 0 ${treeWidth} ${treeHeight}`}
            style={styles.treeContainer}
          >
            {treeData.map((node, index) => renderTreeNode(node, index))}
          </Svg>
        </ScrollView>
      </ScrollView>

      {selectedMember && (
        <Card style={styles.selectedMemberCard}>
          <Card.Content>
            <Title>{selectedMember.firstName} {selectedMember.lastName}</Title>
            {selectedMember.dateOfBirth && (
              <Text>Born: {new Date(selectedMember.dateOfBirth).toLocaleDateString()}</Text>
            )}
            {selectedMember.gender && (
              <Text>Gender: {selectedMember.gender}</Text>
            )}
          </Card.Content>
        </Card>
      )}

      <FAB
        icon="share-variant"
        onPress={() => void shareTree()}
        style={styles.fab}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  header: {
    padding: 16,
    backgroundColor: '#fff',
    elevation: 2,
  },
  title: {
    fontSize: 24,
    marginBottom: 12,
  },
  controls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  controlChip: {
    marginRight: 8,
    marginBottom: 4,
  },
  scrollContainer: {
    padding: 16,
  },
  treeContainer: {
    backgroundColor: '#fff',
    borderRadius: 8,
    elevation: 2,
  },
  selectedMemberCard: {
    position: 'absolute',
    bottom: 80,
    left: 16,
    right: 16,
    elevation: 4,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});

export default FamilyTreeScreen;
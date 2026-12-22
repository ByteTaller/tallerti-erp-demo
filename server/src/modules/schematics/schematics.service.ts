import { v4 as uuidv4 } from 'uuid';
import { db } from '../../database/db.js';

export class SchematicsService {
  getMotherboards() {
    const rows = db.prepare(`
      SELECT 
        m.id, m.code_name as codeName, m.brand, m.compatible_models as compatibleModels,
        m.power_rails_reference_json as powerRailsReferenceJson,
        m.boardview_elements_json as boardviewElementsJson,
        m.created_at as createdAt,
        (SELECT COUNT(*) FROM hardware_fault_solutions f WHERE f.motherboard_id = m.id) as faultCount,
        (SELECT COUNT(*) FROM hardware_schematics s WHERE s.motherboard_id = m.id) as schematicFilesCount
      FROM motherboard_models m
      ORDER BY m.code_name ASC
    `).all() as any[];

    return rows.map(r => ({
      ...r,
      powerRailsReference: JSON.parse(r.powerRailsReferenceJson || '{}'),
      boardviewElements: JSON.parse(r.boardviewElementsJson || '[]')
    }));
  }

  getMotherboardByCode(code: string) {
    const row = db.prepare(`
      SELECT 
        m.id, m.code_name as codeName, m.brand, m.compatible_models as compatibleModels,
        m.power_rails_reference_json as powerRailsReferenceJson,
        m.boardview_elements_json as boardviewElementsJson,
        m.created_at as createdAt
      FROM motherboard_models m
      WHERE UPPER(m.code_name) = UPPER(?)
    `).get(code) as any;

    if (!row) return null;

    const faults = db.prepare(`
      SELECT 
        id, symptom_title as symptomTitle, symptom_description as symptomDescription,
        faulty_components as faultyComponents, solution_steps as solutionSteps,
        verified_by as verifiedBy, created_at as createdAt
      FROM hardware_fault_solutions
      WHERE motherboard_id = ?
      ORDER BY created_at DESC
    `).all(row.id) as any[];

    const files = db.prepare(`
      SELECT 
        id, file_name as fileName, file_type as fileType,
        file_path as filePath, file_size_bytes as fileSizeBytes, version, created_at as createdAt
      FROM hardware_schematics
      WHERE motherboard_id = ?
    `).all(row.id) as any[];

    return {
      ...row,
      powerRailsReference: JSON.parse(row.powerRailsReferenceJson || '{}'),
      boardviewElements: JSON.parse(row.boardviewElementsJson || '[]'),
      faults,
      files
    };
  }

  searchFaults(query?: string) {
    let sql = `
      SELECT 
        f.id, f.motherboard_id as motherboardId, m.code_name as motherboardCode, m.brand,
        f.symptom_title as symptomTitle, f.symptom_description as symptomDescription,
        f.faulty_components as faultyComponents, f.solution_steps as solutionSteps,
        f.verified_by as verifiedBy, f.created_at as createdAt
      FROM hardware_fault_solutions f
      JOIN motherboard_models m ON f.motherboard_id = m.id
      WHERE 1=1
    `;
    const params: any[] = [];
    if (query) {
      sql += ` AND (
        f.symptom_title LIKE ? OR 
        f.symptom_description LIKE ? OR 
        f.faulty_components LIKE ? OR 
        m.code_name LIKE ?
      )`;
      const wild = `%${query}%`;
      params.push(wild, wild, wild, wild);
    }
    sql += ` ORDER BY f.created_at DESC`;

    return db.prepare(sql).all(...params);
  }

  addFault(data: {
    motherboardId: string;
    symptomTitle: string;
    symptomDescription: string;
    faultyComponents: string;
    solutionSteps: string;
    verifiedBy?: string;
  }) {
    const id = uuidv4();
    db.prepare(`
      INSERT INTO hardware_fault_solutions (
        id, motherboard_id, symptom_title, symptom_description,
        faulty_components, solution_steps, verified_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, data.motherboardId, data.symptomTitle, data.symptomDescription,
      data.faultyComponents, data.solutionSteps, data.verifiedBy || 'Técnico TallerTI'
    );
    return db.prepare(`SELECT * FROM hardware_fault_solutions WHERE id = ?`).get(id);
  }
}

export const schematicsService = new SchematicsService();
